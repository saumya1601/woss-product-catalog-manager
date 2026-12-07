import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  BehaviorSubject,
  EMPTY,
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product, SearchQueryParams } from '../../core/models/catalog.models';
import { CatalogApiService } from '../../core/services/catalog-api.service';
import { CatalogStoreService } from '../../core/services/catalog-store.service';
import { ErrorBannerComponent } from '../../shared/components/error-banner/error-banner.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { ProductGridComponent } from '../../shared/components/product-grid/product-grid.component';

@Component({
  selector: 'app-search',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    LoadingSpinnerComponent,
    ErrorBannerComponent,
    ProductGridComponent,
  ],
  templateUrl: './search.component.html',
  styleUrl: './search.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchComponent implements OnInit {
  private readonly api = inject(CatalogApiService);
  private readonly store = inject(CatalogStoreService);
  private readonly destroyRef = inject(DestroyRef);

  readonly searchControl = new FormControl('', { nonNullable: true });
  private readonly searchParamsSubject = new BehaviorSubject<SearchQueryParams>({
    query: '',
    limit: environment.defaultPageSize,
    skip: 0,
  });

  readonly params$ = this.searchParamsSubject.asObservable();
  readonly products$ = this.store.activeProducts$;
  readonly total$ = this.store.activeTotal$;
  readonly wishlistIds$ = this.store.wishlistIds$;
  readonly mutationError$ = this.store.mutationError$;

  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly hasSearched = signal(false);
  readonly busyProductId = signal<number | string | null>(null);
  readonly emptySet = new Set<number | string>();

  ngOnInit(): void {
    // Debounce keystrokes and reset pagination to skip=0 whenever the query changes
    this.searchControl.valueChanges
      .pipe(
        map((value) => value.trim()),
        debounceTime(350),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((query) => {
        const current = this.searchParamsSubject.value;
        this.searchParamsSubject.next({ ...current, query, skip: 0 });
      });

    // switchMap guarantees only the latest search request updates the UI
    this.searchParamsSubject
      .pipe(
        switchMap((params) => {
          if (!params.query) {
            this.hasSearched.set(false);
            this.loading.set(false);
            this.loadError.set(null);
            return of(null);
          }

          this.hasSearched.set(true);
          this.loading.set(true);
          this.loadError.set(null);

          return this.api.searchProducts(params, this.store.simulateFailure).pipe(
            tap((response) => {
              this.store.setActiveServerPage({
                source: 'search',
                label: `Search: "${params.query}"`,
                searchQuery: params.query,
                skip: params.skip,
                serverProducts: response.products,
                serverTotal: response.total,
              });
              this.loading.set(false);
            }),
            catchError((err: unknown) => {
              this.loading.set(false);
              this.loadError.set(err instanceof Error ? err.message : 'Search failed.');
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  submitImmediateSearch(): void {
    const query = this.searchControl.value.trim();
    const current = this.searchParamsSubject.value;
    this.searchParamsSubject.next({ ...current, query, skip: 0 });
  }

  onPageChange(newSkip: number): void {
    const current = this.searchParamsSubject.value;
    this.searchParamsSubject.next({ ...current, skip: newSkip });
  }

  retrySearch(): void {
    this.searchParamsSubject.next({ ...this.searchParamsSubject.value });
  }

  endpointHint(params: SearchQueryParams): string {
    return `GET /products/search?q=${params.query}&limit=${params.limit}&skip=${params.skip}`;
  }

  emptySearchMessage(query: string): string {
    return `No products matched "${query}". Try another keyword.`;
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
