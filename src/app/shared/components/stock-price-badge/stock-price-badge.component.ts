import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-stock-price-badge',
  imports: [CurrencyPipe],
  templateUrl: './stock-price-badge.component.html',
  styleUrl: './stock-price-badge.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockPriceBadgeComponent {
  readonly price = input<number | null>(null);
  readonly stock = input.required<number>();
  readonly outOfStock = input<boolean>(false);
  readonly showPrice = input<boolean>(true);

  readonly isOutOfStock = computed(() => this.outOfStock() || this.stock() <= 0);

  readonly statusLabel = computed(() => {
    if (this.isOutOfStock()) {
      return 'Out of stock';
    }
    if (this.stock() <= 5) {
      return 'Low stock';
    }
    return 'In stock';
  });

  readonly statusVariant = computed<'danger' | 'warning' | 'success'>(() => {
    if (this.isOutOfStock()) {
      return 'danger';
    }
    if (this.stock() <= 5) {
      return 'warning';
    }
    return 'success';
  });
}
