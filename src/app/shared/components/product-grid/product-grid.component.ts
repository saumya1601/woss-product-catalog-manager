import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { Product, SortField, SortOrder } from '../../../core/models/catalog.models';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { PaginationComponent } from '../pagination/pagination.component';
import { SortDropdownComponent } from '../sort-dropdown/sort-dropdown.component';
import { StockPriceBadgeComponent } from '../stock-price-badge/stock-price-badge.component';

@Component({
  selector: 'app-product-grid',
  imports: [
    CurrencyPipe,
    DecimalPipe,
    ConfirmDialogComponent,
    PaginationComponent,
    SortDropdownComponent,
    StockPriceBadgeComponent,
  ],
  templateUrl: './product-grid.component.html',
  styleUrl: './product-grid.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductGridComponent {
  readonly products = input.required<Product[]>();
  readonly total = input<number>(0);
  readonly limit = input<number>(6);
  readonly skip = input<number>(0);
  readonly mode = input<'category' | 'search' | 'wishlist'>('category');
  readonly searchQuery = input<string>('');
  readonly sortBy = input<SortField>('rating');
  readonly order = input<SortOrder>('desc');
  readonly showSort = input<boolean>(false);
  readonly showPagination = input<boolean>(true);
  readonly loading = input<boolean>(false);
  readonly endpointHint = input<string>('');
  readonly wishlistIds = input<Set<number | string>>(new Set());
  readonly busyProductId = input<number | string | null>(null);
  readonly emptyTitle = input<string>('No products found');
  readonly emptyMessage = input<string>('Try another query or add a new product.');
  readonly emptyActionLabel = input<string>('');

  readonly toggleOutOfStock = output<Product>();
  readonly deleteConfirmed = output<Product>();
  readonly toggleWishlist = output<Product>();
  readonly sortChange = output<{ sortBy: SortField; order: SortOrder }>();
  readonly pageChange = output<number>();
  readonly emptyAction = output<void>();

  readonly pendingDeleteProduct = signal<Product | null>(null);

  readonly deleteDialogMessage = computed(() => {
    const product = this.pendingDeleteProduct();
    return product ? `Remove "${product.title}" from the catalog?` : '';
  });

  readonly summaryLabel = computed(() => {
    const count = this.products().length;
    const totalCount = this.total() || count;
    if (this.mode() === 'search') {
      return `${totalCount} ${totalCount === 1 ? 'result' : 'results'} for "${this.searchQuery()}"`;
    }
    if (this.mode() === 'wishlist') {
      return `${count} saved ${count === 1 ? 'product' : 'products'}`;
    }
    return `${count} of ${totalCount} products`;
  });

  isOutOfStock(product: Product): boolean {
    return Boolean(product.outOfStock) || product.stock <= 0;
  }

  requestDelete(product: Product): void {
    this.pendingDeleteProduct.set(product);
  }

  cancelDelete(): void {
    this.pendingDeleteProduct.set(null);
  }

  confirmDelete(): void {
    const product = this.pendingDeleteProduct();
    this.pendingDeleteProduct.set(null);
    if (product) {
      this.deleteConfirmed.emit(product);
    }
  }
}
