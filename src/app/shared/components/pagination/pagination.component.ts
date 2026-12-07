import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  templateUrl: './pagination.component.html',
  styleUrl: './pagination.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginationComponent {
  readonly total = input.required<number>();
  readonly limit = input.required<number>();
  readonly skip = input.required<number>();
  readonly disabled = input<boolean>(false);

  readonly pageChange = output<number>();

  readonly totalPages = computed(() => {
    const lim = Math.max(1, this.limit());
    return Math.max(1, Math.ceil(this.total() / lim));
  });

  readonly currentPage = computed(() => {
    const lim = Math.max(1, this.limit());
    return Math.min(this.totalPages(), Math.floor(this.skip() / lim) + 1);
  });

  readonly hasPrevious = computed(() => this.currentPage() > 1);
  readonly hasNext = computed(() => this.skip() + this.limit() < this.total());

  readonly rangeStart = computed(() => (this.total() === 0 ? 0 : this.skip() + 1));
  readonly rangeEnd = computed(() => Math.min(this.total(), this.skip() + this.limit()));

  readonly visiblePages = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const start = Math.max(1, current - 2);
    const end = Math.min(total, start + 4);
    const adjustedStart = Math.max(1, end - 4);
    const pages: number[] = [];
    for (let p = adjustedStart; p <= end; p += 1) {
      pages.push(p);
    }
    return pages;
  });

  goToPage(page: number): void {
    if (this.disabled() || page < 1 || page > this.totalPages() || page === this.currentPage()) {
      return;
    }
    this.pageChange.emit((page - 1) * this.limit());
  }

  previousPage(): void {
    if (this.hasPrevious() && !this.disabled()) {
      this.pageChange.emit(Math.max(0, this.skip() - this.limit()));
    }
  }

  nextPage(): void {
    if (this.hasNext() && !this.disabled()) {
      this.pageChange.emit(this.skip() + this.limit());
    }
  }
}
