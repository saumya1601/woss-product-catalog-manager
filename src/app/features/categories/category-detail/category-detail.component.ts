import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject, EMPTY, catchError, filter, finalize, map, switchMap, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CategoryQueryParams,
  NewProductPayload,
  Product,
  SortField,
  SortOrder,
} from '../../../core/models/catalog.models';
import { CatalogApiService } from '../../../core/services/catalog-api.service';
import { CatalogStoreService } from '../../../core/services/catalog-store.service';
import { ErrorBannerComponent } from '../../../shared/components/error-banner/error-banner.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { ProductFormComponent } from '../../../shared/components/product-form/product-form.component';
import { ProductGridComponent } from '../../../shared/components/product-grid/product-grid.component';

@Component({
  selector: 'app-category-detail',
  imports: [
    AsyncPipe,
    RouterLink,
    LoadingSpinnerComponent,
    ErrorBannerComponent,
    ProductFormComponent,
    ProductGridComponent,
  ],
  templateUrl: './category-detail.component.html',
  styleUrl: './category-detail.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(CatalogApiService);
  private readonly store = inject(CatalogStoreService);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild(ProductFormComponent) private productFormComponent?: ProductFormComponent;

  private readonly querySubject = new BehaviorSubject<CategoryQueryParams>({
    slug: '',
    limit: environment.defaultPageSize,
    skip: 0,
    sortBy: 'rating',
    order: 'desc',
  });

  readonly query$ = this.querySubject.asObservable();
  readonly products$ = this.store.activeProducts$;
  readonly total$ = this.store.activeTotal$;
  readonly categories$ = this.store.categories$;
  readonly wishlistIds$ = this.store.wishlistIds$;
  readonly mutationError$ = this.store.mutationError$;

  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly showCreateForm = signal(false);
  readonly creatingProduct = signal(false);
  readonly busyProductId = signal<number | string | null>(null);
  readonly emptySet = new Set<number | string>();

  ngOnInit(): void {
    this.store.loadCategories().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();

    // Reset skip=0 atomically whenever the category route param changes
    this.route.paramMap
      .pipe(
        map((params) => params.get('slug') ?? ''),
        filter((slug) => slug.length > 0),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((slug) => {
        const current = this.querySubject.value;
        this.querySubject.next({ ...current, slug, skip: 0 });
      });

    // switchMap cancels stale HTTP calls during rapid category/page/sort changes
    this.querySubject
      .pipe(
        filter((query) => query.slug.length > 0),
        tap(() => {
          this.loading.set(true);
          this.loadError.set(null);
        }),
        switchMap((query) =>
          this.api.getCategoryProducts(query, this.store.simulateFailure).pipe(
            tap((response) => {
              this.store.setActiveServerPage({
                source: 'category',
                label: `Category: ${query.slug}`,
                categorySlug: query.slug,
                skip: query.skip,
                serverProducts: response.products,
                serverTotal: response.total,
              });
              this.loading.set(false);
            }),
            catchError((err: unknown) => {
              this.loading.set(false);
              this.loadError.set(
                err instanceof Error ? err.message : 'Failed to load category products.',
              );
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  endpointHint(query: CategoryQueryParams): string {
    return `GET /products/category/${query.slug}?limit=${query.limit}&skip=${query.skip}&sortBy=${query.sortBy}&order=${query.order}`;
  }

  emptyCategoryMessage(slug: string): string {
    return `There aren't any products under "${slug}" yet. Add the first one to populate this category.`;
  }

  onSortChange(change: { sortBy: SortField; order: SortOrder }): void {
    const current = this.querySubject.value;
    // Reset pagination to first page (skip=0) whenever sort changes
    this.querySubject.next({
      ...current,
      sortBy: change.sortBy,
      order: change.order,
      skip: 0,
    });
  }

  onPageChange(newSkip: number): void {
    const current = this.querySubject.value;
    this.querySubject.next({ ...current, skip: newSkip });
  }

  retryLoad(): void {
    this.querySubject.next({ ...this.querySubject.value });
  }

  onCreateProduct(payload: NewProductPayload): void {
    this.creatingProduct.set(true);
    this.store
      .createProduct(payload)
      .pipe(
        finalize(() => this.creatingProduct.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.productFormComponent?.resetForm();
          this.showCreateForm.set(false);
        },
        error: () => undefined,
      });
  }

  onToggleOutOfStock(product: Product): void {
    this.busyProductId.set(product.id);
    this.store
      .toggleOutOfStock(product)
      .pipe(
        finalize(() => this.busyProductId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({ error: () => undefined });
  }

  onDeleteProduct(product: Product): void {
    this.busyProductId.set(product.id);
    this.store
      .deleteProduct(product)
      .pipe(
        finalize(() => this.busyProductId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({ error: () => undefined });
  }

  onToggleWishlist(product: Product): void {
    this.store.toggleWishlist(product);
  }

  dismissMutationError(): void {
    this.store.clearMutationError();
  }
}
