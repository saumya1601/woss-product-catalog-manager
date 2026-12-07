import { Injectable, inject } from '@angular/core';
import {
  BehaviorSubject,
  Observable,
  catchError,
  combineLatest,
  delay,
  forkJoin,
  map,
  of,
  tap,
  throwError,
} from 'rxjs';
import {
  ActivePageSummary,
  CategoryItem,
  DashboardStats,
  NewProductPayload,
  Product,
} from '../models/catalog.models';
import { CatalogApiService } from './catalog-api.service';

export interface ActiveListState {
  source: 'category' | 'search' | null;
  label: string;
  categorySlug?: string;
  searchQuery?: string;
  skip: number;
  products: Product[];
  total: number;
}

const INITIAL_ACTIVE_LIST: ActiveListState = {
  source: null,
  label: '',
  skip: 0,
  products: [],
  total: 0,
};

@Injectable({ providedIn: 'root' })
export class CatalogStoreService {
  private readonly api = inject(CatalogApiService);

  private localIdSequence = 0;
  private createdProducts: Product[] = [];
  private deletedProductIds = new Set<number | string>();
  private outOfStockOverrides = new Map<number | string, boolean>();

  private readonly categoriesSubject = new BehaviorSubject<CategoryItem[]>([]);
  private readonly categoriesLoadingSubject = new BehaviorSubject<boolean>(false);
  private readonly categoriesErrorSubject = new BehaviorSubject<string | null>(null);

  private readonly totalCatalogProductsSubject = new BehaviorSubject<number>(0);
  private readonly dashboardLoadingSubject = new BehaviorSubject<boolean>(false);
  private readonly dashboardErrorSubject = new BehaviorSubject<string | null>(null);

  private readonly activeListSubject = new BehaviorSubject<ActiveListState>(INITIAL_ACTIVE_LIST);
  private readonly activePageSummarySubject = new BehaviorSubject<ActivePageSummary | null>(null);

  private readonly simulateFailureSubject = new BehaviorSubject<boolean>(false);
  private readonly mutationErrorSubject = new BehaviorSubject<string | null>(null);
  private readonly navigationNoticeSubject = new BehaviorSubject<string | null>(null);
  private readonly wishlistSubject = new BehaviorSubject<Product[]>([]);

  readonly categories$ = this.categoriesSubject.asObservable();
  readonly categoriesLoading$ = this.categoriesLoadingSubject.asObservable();
  readonly categoriesError$ = this.categoriesErrorSubject.asObservable();

  readonly totalCatalogProducts$ = this.totalCatalogProductsSubject.asObservable();
  readonly dashboardLoading$ = this.dashboardLoadingSubject.asObservable();
  readonly dashboardError$ = this.dashboardErrorSubject.asObservable();

  readonly activeList$ = this.activeListSubject.asObservable();
  readonly activeProducts$ = this.activeList$.pipe(map((state) => state.products));
  readonly activeTotal$ = this.activeList$.pipe(map((state) => state.total));
  readonly activePageSummary$ = this.activePageSummarySubject.asObservable();

  readonly simulateFailure$ = this.simulateFailureSubject.asObservable();
  readonly mutationError$ = this.mutationErrorSubject.asObservable();
  readonly navigationNotice$ = this.navigationNoticeSubject.asObservable();
  readonly wishlist$ = this.wishlistSubject.asObservable();
  readonly wishlistIds$ = this.wishlist$.pipe(map((items) => new Set(items.map((p) => p.id))));

  /**
   * Derived reactive dashboard stats combining category totals, catalog product count,
   * stock status breakdown, top categories, wishlist size, and average price/rating
   * of whichever paginated view was last visited.
   */
  readonly dashboardStats$: Observable<DashboardStats> = combineLatest([
    this.categories$,
    this.totalCatalogProducts$,
    this.activePageSummary$,
    this.wishlist$,
  ]).pipe(
    map(([categories, totalProducts, summary, wishlist]) => {
      const items = summary?.items ?? [];
      const averagePrice =
        items.length > 0
          ? items.reduce((sum, item) => sum + item.price, 0) / items.length
          : null;

      const ratedItems = items.filter((item) => typeof item.rating === 'number');
      const averageRating =
        ratedItems.length > 0
          ? ratedItems.reduce((sum, item) => sum + (item.rating ?? 0), 0) / ratedItems.length
          : null;

      let inStockCount = 0;
      let lowStockCount = 0;
      let outOfStockCount = 0;
      for (const item of items) {
        if (Boolean(item.outOfStock) || item.stock <= 0) {
          outOfStockCount += 1;
        } else if (item.stock <= 5) {
          lowStockCount += 1;
        } else {
          inStockCount += 1;
        }
      }

      const topCategories = [...categories]
        .sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
        .slice(0, 4);

      return {
        totalCategories: categories.length,
        totalProducts,
        lastViewLabel: summary?.label ?? 'No catalog view visited yet',
        lastViewSource: summary?.source ?? null,
        pageItemCount: items.length,
        averagePrice,
        averageRating,
        inStockCount,
        lowStockCount,
        outOfStockCount,
        topCategories,
        wishlistCount: wishlist.length,
      };
    }),
  );

  get simulateFailure(): boolean {
    return this.simulateFailureSubject.value;
  }

  setSimulateFailure(enabled: boolean): void {
    this.simulateFailureSubject.next(enabled);
  }

  clearMutationError(): void {
    this.mutationErrorSubject.next(null);
  }

  setNavigationNotice(message: string | null): void {
    this.navigationNoticeSubject.next(message);
  }

  loadCategories(force = false): Observable<CategoryItem[]> {
    if (!force && this.categoriesSubject.value.length > 0 && !this.simulateFailure) {
      return of(this.categoriesSubject.value);
    }

    this.categoriesLoadingSubject.next(true);
    this.categoriesErrorSubject.next(null);

    return this.api.getCategories(this.simulateFailure).pipe(
      tap((categories) => {
        this.categoriesSubject.next(categories);
        this.categoriesLoadingSubject.next(false);
        this.fetchCategoryCounts(categories);
      }),
      catchError((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Failed to load categories.';
        this.categoriesLoadingSubject.next(false);
        this.categoriesErrorSubject.next(message);
        return of([]);
      }),
    );
  }

  ensureCategoriesLoaded(): Observable<CategoryItem[]> {
    if (this.categoriesSubject.value.length > 0) {
      return of(this.categoriesSubject.value);
    }
    return this.api.getCategories(false).pipe(
      tap((categories) => {
        this.categoriesSubject.next(categories);
        this.fetchCategoryCounts(categories);
      }),
      catchError(() => of([])),
    );
  }

  loadTotalProductCount(): Observable<number> {
    this.dashboardLoadingSubject.next(true);
    this.dashboardErrorSubject.next(null);

    return this.api.getTotalProductCount(this.simulateFailure).pipe(
      map((serverTotal) => {
        const adjusted = Math.max(
          0,
          serverTotal + this.createdProducts.length - this.deletedProductIds.size,
        );
        this.totalCatalogProductsSubject.next(adjusted);
        this.dashboardLoadingSubject.next(false);
        return adjusted;
      }),
      catchError((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Failed to load catalog summary.';
        this.dashboardLoadingSubject.next(false);
        this.dashboardErrorSubject.next(message);
        return of(this.totalCatalogProductsSubject.value);
      }),
    );
  }

  /**
   * Reconciles a server-returned page with local creations, deletions, and stock overrides,
   * and records the page as the active view for reactive Dashboard averages.
   */
  setActiveServerPage(params: {
    source: 'category' | 'search';
    label: string;
    categorySlug?: string;
    searchQuery?: string;
    skip: number;
    serverProducts: Product[];
    serverTotal: number;
  }): void {
    const filteredServer = params.serverProducts
      .filter((p) => !this.deletedProductIds.has(p.id))
      .map((p) => this.applyLocalOverrides(p));

    let extraLocalItems: Product[] = [];
    if (params.source === 'category' && params.categorySlug) {
      extraLocalItems = this.createdProducts
        .filter((p) => p.category === params.categorySlug && !this.deletedProductIds.has(p.id))
        .map((p) => this.applyLocalOverrides(p));
    } else if (params.source === 'search' && params.searchQuery) {
      const q = params.searchQuery.trim().toLowerCase();
      extraLocalItems = this.createdProducts
        .filter(
          (p) =>
            !this.deletedProductIds.has(p.id) &&
            (p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)),
        )
        .map((p) => this.applyLocalOverrides(p));
    }

    const visibleProducts =
      params.skip === 0 ? [...extraLocalItems, ...filteredServer] : filteredServer;

    const deletedServerCount = params.serverProducts.filter((p) =>
      this.deletedProductIds.has(p.id),
    ).length;
    const reconciledTotal = Math.max(
      visibleProducts.length,
      params.serverTotal + extraLocalItems.length - deletedServerCount,
    );

    const nextState: ActiveListState = {
      source: params.source,
      label: params.label,
      categorySlug: params.categorySlug,
      searchQuery: params.searchQuery,
      skip: params.skip,
      products: visibleProducts,
      total: reconciledTotal,
    };

    this.activeListSubject.next(nextState);
    this.activePageSummarySubject.next({
      source: params.source,
      label: params.label,
      items: visibleProducts,
    });
  }

  /**
   * Creates a product via DummyJSON and generates a guaranteed unique client-side ID
   * so multiple creations in one session never collide on DummyJSON's static returned ID.
   */
  createProduct(payload: NewProductPayload): Observable<Product> {
    this.mutationErrorSubject.next(null);

    return this.api.createProduct(payload, this.simulateFailure).pipe(
      map((apiProduct) => {
        const uniqueLocalId = this.generateUniqueLocalId();
        const created: Product = {
          ...apiProduct,
          title: payload.title,
          price: payload.price,
          stock: payload.stock,
          category: payload.category,
          id: uniqueLocalId,
          outOfStock: payload.stock === 0,
          isLocalOnly: true,
        };

        this.createdProducts = [created, ...this.createdProducts];
        this.totalCatalogProductsSubject.next(this.totalCatalogProductsSubject.value + 1);
        this.adjustCategoryCount(created.category, 1);

        const currentList = this.activeListSubject.value;
        if (currentList.source === 'category' && currentList.categorySlug === created.category) {
          const updatedProducts = [created, ...currentList.products];
          const updatedList: ActiveListState = {
            ...currentList,
            products: updatedProducts,
            total: currentList.total + 1,
          };
          this.activeListSubject.next(updatedList);
          this.activePageSummarySubject.next({
            source: currentList.source,
            label: currentList.label,
            items: updatedProducts,
          });
        }

        return created;
      }),
      catchError((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Failed to create product.';
        this.mutationErrorSubject.next(message);
        return throwError(() => new Error(message));
      }),
    );
  }

  /**
   * Optimistically toggles a product's Out of Stock flag and rolls back to the prior state
   * if the underlying HTTP PATCH request fails.
   */
  toggleOutOfStock(product: Product): Observable<Product> {
    this.mutationErrorSubject.next(null);

    const previousList = this.activeListSubject.value;
    const previousSummary = this.activePageSummarySubject.value;
    const previousOverrides = new Map(this.outOfStockOverrides);
    const previousCreated = [...this.createdProducts];
    const previousWishlist = [...this.wishlistSubject.value];

    const currentlyOutOfStock = this.isProductOutOfStock(product);
    const nextOutOfStock = !currentlyOutOfStock;
    const optimisticProduct: Product = { ...product, outOfStock: nextOutOfStock };

    this.outOfStockOverrides.set(product.id, nextOutOfStock);
    this.createdProducts = this.createdProducts.map((p) =>
      p.id === product.id ? optimisticProduct : p,
    );
    this.wishlistSubject.next(
      this.wishlistSubject.value.map((p) => (p.id === product.id ? optimisticProduct : p)),
    );

    const optimisticListProducts = previousList.products.map((p) =>
      p.id === product.id ? optimisticProduct : p,
    );
    this.activeListSubject.next({ ...previousList, products: optimisticListProducts });
    if (previousSummary) {
      this.activePageSummarySubject.next({
        ...previousSummary,
        items: previousSummary.items.map((p) => (p.id === product.id ? optimisticProduct : p)),
      });
    }

    const request$: Observable<Product> =
      product.isLocalOnly && !this.simulateFailure
        ? of(optimisticProduct).pipe(delay(40))
        : this.api.updateProductStock(
            product.id,
            nextOutOfStock ? 0 : Math.max(1, product.stock),
            this.simulateFailure,
          );

    return request$.pipe(
      map(() => optimisticProduct),
      catchError((err: unknown) => {
        // Roll back optimistic state on failure
        this.outOfStockOverrides = previousOverrides;
        this.createdProducts = previousCreated;
        this.wishlistSubject.next(previousWishlist);
        this.activeListSubject.next(previousList);
        this.activePageSummarySubject.next(previousSummary);

        const message =
          err instanceof Error
            ? `Failed to update "${product.title}" — changes were rolled back. (${err.message})`
            : `Failed to update "${product.title}" — changes were rolled back.`;
        this.mutationErrorSubject.next(message);
        return throwError(() => new Error(message));
      }),
    );
  }

  /**
   * Optimistically deletes a product from local view state and rolls back to the prior state
   * if the HTTP DELETE request fails.
   */
  deleteProduct(product: Product): Observable<void> {
    this.mutationErrorSubject.next(null);

    const previousList = this.activeListSubject.value;
    const previousSummary = this.activePageSummarySubject.value;
    const previousDeletedIds = new Set(this.deletedProductIds);
    const previousCreated = [...this.createdProducts];
    const previousTotalCatalog = this.totalCatalogProductsSubject.value;
    const previousCategories = [...this.categoriesSubject.value];
    const previousWishlist = [...this.wishlistSubject.value];

    this.deletedProductIds.add(product.id);
    this.createdProducts = this.createdProducts.filter((p) => p.id !== product.id);
    this.wishlistSubject.next(this.wishlistSubject.value.filter((p) => p.id !== product.id));
    this.totalCatalogProductsSubject.next(Math.max(0, previousTotalCatalog - 1));
    this.adjustCategoryCount(product.category, -1);

    const optimisticProducts = previousList.products.filter((p) => p.id !== product.id);
    this.activeListSubject.next({
      ...previousList,
      products: optimisticProducts,
      total: Math.max(0, previousList.total - 1),
    });
    if (previousSummary) {
      this.activePageSummarySubject.next({
        ...previousSummary,
        items: previousSummary.items.filter((p) => p.id !== product.id),
      });
    }

    const request$: Observable<{ id: number | string; isDeleted?: boolean }> =
      product.isLocalOnly && !this.simulateFailure
        ? of({ id: product.id, isDeleted: true }).pipe(delay(40))
        : this.api.deleteProduct(product.id, this.simulateFailure);

    return request$.pipe(
      map(() => undefined),
      catchError((err: unknown) => {
        // Roll back optimistic deletion on failure
        this.deletedProductIds = previousDeletedIds;
        this.createdProducts = previousCreated;
        this.wishlistSubject.next(previousWishlist);
        this.totalCatalogProductsSubject.next(previousTotalCatalog);
        this.categoriesSubject.next(previousCategories);
        this.activeListSubject.next(previousList);
        this.activePageSummarySubject.next(previousSummary);

        const message =
          err instanceof Error
            ? `Failed to delete "${product.title}" — product restored. (${err.message})`
            : `Failed to delete "${product.title}" — product restored.`;
        this.mutationErrorSubject.next(message);
        return throwError(() => new Error(message));
      }),
    );
  }

  toggleWishlist(product: Product): void {
    const existing = this.wishlistSubject.value;
    const isPresent = existing.some((p) => p.id === product.id);
    const next = isPresent
      ? existing.filter((p) => p.id !== product.id)
      : [this.applyLocalOverrides(product), ...existing];
    this.wishlistSubject.next(next);
  }

  private fetchCategoryCounts(categories: CategoryItem[]): void {
    if (categories.length === 0) {
      return;
    }

    const countRequests = categories.map((category) =>
      this.api.getCategoryProductCount(category.slug, false).pipe(
        map((serverCount) => {
          const localAdditions = this.createdProducts.filter(
            (p) => p.category === category.slug && !this.deletedProductIds.has(p.id),
          ).length;
          return { slug: category.slug, count: serverCount + localAdditions };
        }),
        catchError(() => of({ slug: category.slug, count: undefined })),
      ),
    );

    forkJoin(countRequests).subscribe((results) => {
      const countMap = new Map(results.map((r) => [r.slug, r.count]));
      this.categoriesSubject.next(
        this.categoriesSubject.value.map((category) => ({
          ...category,
          count: countMap.get(category.slug) ?? category.count,
        })),
      );
    });
  }

  private applyLocalOverrides(product: Product): Product {
    const override = this.outOfStockOverrides.get(product.id);
    if (override === undefined) {
      return product;
    }
    return { ...product, outOfStock: override };
  }

  private isProductOutOfStock(product: Product): boolean {
    const override = this.outOfStockOverrides.get(product.id);
    if (override !== undefined) {
      return override;
    }
    return Boolean(product.outOfStock) || product.stock <= 0;
  }

  private adjustCategoryCount(slug: string, delta: number): void {
    this.categoriesSubject.next(
      this.categoriesSubject.value.map((category) => {
        if (category.slug !== slug || category.count === undefined) {
          return category;
        }
        return { ...category, count: Math.max(0, category.count + delta) };
      }),
    );
  }

  private generateUniqueLocalId(): string {
    this.localIdSequence += 1;
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().slice(0, 8)
        : Math.random().toString(36).slice(2, 10);
    return `local-${this.localIdSequence}-${randomPart}`;
  }
}
