import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { combineLatest, map, startWith } from 'rxjs';
import { CatalogStoreService } from '../../../core/services/catalog-store.service';
import { ErrorBannerComponent } from '../../../shared/components/error-banner/error-banner.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';

@Component({
  selector: 'app-category-list',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    RouterLink,
    LoadingSpinnerComponent,
    ErrorBannerComponent,
  ],
  templateUrl: './category-list.component.html',
  styleUrl: './category-list.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryListComponent implements OnInit {
  private readonly store = inject(CatalogStoreService);
  private readonly destroyRef = inject(DestroyRef);

  readonly filterControl = new FormControl('', { nonNullable: true });
  readonly categories$ = this.store.categories$;
  readonly filteredCategories$ = combineLatest([
    this.store.categories$,
    this.filterControl.valueChanges.pipe(startWith('')),
  ]).pipe(
    map(([categories, term]) => {
      const normalized = term.trim().toLowerCase();
      if (!normalized) {
        return categories;
      }
      return categories.filter(
        (cat) =>
          cat.slug.toLowerCase().includes(normalized) ||
          cat.name.toLowerCase().includes(normalized),
      );
    }),
  );

  readonly loading$ = this.store.categoriesLoading$;
  readonly error$ = this.store.categoriesError$;
  readonly notice$ = this.store.navigationNotice$;

  ngOnInit(): void {
    this.store.loadCategories().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  retry(): void {
    this.store.loadCategories(true).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  dismissNotice(): void {
    this.store.setNavigationNotice(null);
  }
}
