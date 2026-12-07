import { AsyncPipe, CurrencyPipe, DecimalPipe } from '@angular/common';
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
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { NewProductPayload } from '../../core/models/catalog.models';
import { CatalogStoreService } from '../../core/services/catalog-store.service';
import { ErrorBannerComponent } from '../../shared/components/error-banner/error-banner.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { ProductFormComponent } from '../../shared/components/product-form/product-form.component';

@Component({
  selector: 'app-dashboard',
  imports: [
    AsyncPipe,
    CurrencyPipe,
    DecimalPipe,
    RouterLink,
    LoadingSpinnerComponent,
    ErrorBannerComponent,
    ProductFormComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
  private readonly store = inject(CatalogStoreService);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild(ProductFormComponent) private productFormComponent?: ProductFormComponent;

  readonly stats$ = this.store.dashboardStats$;
  readonly categories$ = this.store.categories$;
  readonly loading$ = this.store.dashboardLoading$;
  readonly error$ = this.store.dashboardError$;
  readonly mutationError$ = this.store.mutationError$;

  readonly showCreateForm = signal(false);
  readonly creatingProduct = signal(false);

  ngOnInit(): void {
    this.loadSummary();
  }

  loadSummary(): void {
    this.store.loadCategories().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.store.loadTotalProductCount().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  percentOf(count: number, total: number): number {
    if (total <= 0) {
      return 0;
    }
    return Math.round((count / total) * 100);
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

  dismissMutationError(): void {
    this.store.clearMutationError();
  }
}
