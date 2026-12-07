import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Product } from '../../core/models/catalog.models';
import { CatalogStoreService } from '../../core/services/catalog-store.service';
import { ErrorBannerComponent } from '../../shared/components/error-banner/error-banner.component';
import { ProductGridComponent } from '../../shared/components/product-grid/product-grid.component';

@Component({
  selector: 'app-wishlist',
  imports: [AsyncPipe, RouterLink, ErrorBannerComponent, ProductGridComponent],
  templateUrl: './wishlist.component.html',
  styleUrl: './wishlist.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WishlistComponent {
  private readonly store = inject(CatalogStoreService);
  private readonly destroyRef = inject(DestroyRef);

  readonly wishlist$ = this.store.wishlist$;
  readonly wishlistIds$ = this.store.wishlistIds$;
  readonly mutationError$ = this.store.mutationError$;
  readonly busyProductId = signal<number | string | null>(null);
  readonly emptySet = new Set<number | string>();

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
