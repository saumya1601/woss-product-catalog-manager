import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Product } from '../../../core/models/catalog.models';
import { StockPriceBadgeComponent } from '../stock-price-badge/stock-price-badge.component';

@Component({
  selector: 'app-product-card',
  imports: [DecimalPipe, StockPriceBadgeComponent],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  readonly isWishlisted = input<boolean>(false);
  readonly busy = input<boolean>(false);

  readonly toggleOutOfStock = output<Product>();
  readonly deleteRequested = output<Product>();
  readonly toggleWishlist = output<Product>();

  readonly isOutOfStock = computed(
    () => Boolean(this.product().outOfStock) || this.product().stock <= 0,
  );
}
