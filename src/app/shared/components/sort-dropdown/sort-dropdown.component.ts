import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { SortField, SortOption, SortOrder } from '../../../core/models/catalog.models';

export const DEFAULT_SORT_OPTIONS: SortOption[] = [
  { label: 'Price: Low to High', sortBy: 'price', order: 'asc' },
  { label: 'Price: High to Low', sortBy: 'price', order: 'desc' },
  { label: 'Rating: High to Low', sortBy: 'rating', order: 'desc' },
  { label: 'Rating: Low to High', sortBy: 'rating', order: 'asc' },
  { label: 'Title: A to Z', sortBy: 'title', order: 'asc' },
  { label: 'Title: Z to A', sortBy: 'title', order: 'desc' },
];

@Component({
  selector: 'app-sort-dropdown',
  templateUrl: './sort-dropdown.component.html',
  styleUrl: './sort-dropdown.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SortDropdownComponent {
  readonly sortBy = input.required<SortField>();
  readonly order = input.required<SortOrder>();
  readonly options = input<SortOption[]>(DEFAULT_SORT_OPTIONS);
  readonly disabled = input<boolean>(false);

  readonly sortChange = output<{ sortBy: SortField; order: SortOrder }>();

  readonly selectedValue = computed(() => `${this.sortBy()}:${this.order()}`);

  optionValue(option: SortOption): string {
    return `${option.sortBy}:${option.order}`;
  }

  onSelectionChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const [sortBy, order] = select.value.split(':') as [SortField, SortOrder];
    if (sortBy && order) {
      this.sortChange.emit({ sortBy, order });
    }
  }
}
