import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { apiErrorInterceptor } from '../interceptors/api-error.interceptor';
import { Product } from '../models/catalog.models';
import { CatalogStoreService } from './catalog-store.service';

describe('CatalogStoreService', () => {
  let store: CatalogStoreService;
  let httpMock: HttpTestingController;

  const sampleProducts: Product[] = [
    {
      id: 10,
      title: 'Studio Monitor',
      price: 300,
      stock: 12,
      category: 'electronics',
      rating: 4.5,
    },
    {
      id: 11,
      title: 'Mechanical Keyboard',
      price: 150,
      stock: 6,
      category: 'electronics',
      rating: 4.9,
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    store = TestBed.inject(CatalogStoreService);
    httpMock = TestBed.inject(HttpTestingController);

    store.setActiveServerPage({
      source: 'category',
      label: 'Category: electronics',
      categorySlug: 'electronics',
      skip: 0,
      serverProducts: sampleProducts,
      serverTotal: 2,
    });
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('assigns distinct local IDs when DummyJSON returns the same static ID on create (Edge Case 4.1)', () => {
    let firstCreated: Product | undefined;
    let secondCreated: Product | undefined;

    store
      .createProduct({ title: 'First Item', price: 25, stock: 5, category: 'electronics' })
      .subscribe((p) => {
        firstCreated = p;
      });
    const req1 = httpMock.expectOne(`${environment.apiBaseUrl}/products/add`);
    req1.flush({ id: 195, title: 'First Item', price: 25, stock: 5, category: 'electronics' });

    store
      .createProduct({ title: 'Second Item', price: 45, stock: 9, category: 'electronics' })
      .subscribe((p) => {
        secondCreated = p;
      });
    const req2 = httpMock.expectOne(`${environment.apiBaseUrl}/products/add`);
    req2.flush({ id: 195, title: 'Second Item', price: 45, stock: 9, category: 'electronics' });

    expect(firstCreated).toBeDefined();
    expect(secondCreated).toBeDefined();
    expect(firstCreated!.id).not.toBe(secondCreated!.id);

    let activeProducts: Product[] = [];
    store.activeProducts$.subscribe((list) => (activeProducts = list)).unsubscribe();

    expect(activeProducts.some((p) => p.title === 'First Item')).toBe(true);
    expect(activeProducts.some((p) => p.title === 'Second Item')).toBe(true);
    expect(activeProducts.length).toBe(4);
  });

  it('optimistically toggles Out of Stock and rolls back when HTTP PATCH fails (Edge Case 4.3)', () => {
    const target = sampleProducts[0];
    let rollbackError = '';

    store.toggleOutOfStock(target).subscribe({
      error: (err: Error) => {
        rollbackError = err.message;
      },
    });

    // Optimistic update must be visible immediately before HTTP resolves
    let duringFlight: Product[] = [];
    store.activeProducts$.subscribe((list) => (duringFlight = list)).unsubscribe();
    expect(duringFlight.find((p) => p.id === target.id)?.outOfStock).toBe(true);

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/products/${target.id}`);
    expect(req.request.method).toBe('PATCH');
    req.flush({ message: 'Server error' }, { status: 500, statusText: 'Server Error' });

    // State must roll back after failure
    let afterFailure: Product[] = [];
    store.activeProducts$.subscribe((list) => (afterFailure = list)).unsubscribe();
    expect(afterFailure.find((p) => p.id === target.id)?.outOfStock).toBeUndefined();
    expect(rollbackError).toContain('rolled back');
  });

  it('optimistically deletes a product and restores it when HTTP DELETE fails (Edge Case 4.3)', () => {
    const target = sampleProducts[1];

    store.deleteProduct(target).subscribe({ error: () => undefined });

    let duringFlight: Product[] = [];
    let totalDuringFlight = 0;
    store.activeProducts$.subscribe((list) => (duringFlight = list)).unsubscribe();
    store.activeTotal$.subscribe((t) => (totalDuringFlight = t)).unsubscribe();
    expect(duringFlight.length).toBe(1);
    expect(totalDuringFlight).toBe(1);

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/products/${target.id}`);
    expect(req.request.method).toBe('DELETE');
    req.flush({ message: 'Delete failed' }, { status: 500, statusText: 'Server Error' });

    let afterFailure: Product[] = [];
    let totalAfterFailure = 0;
    store.activeProducts$.subscribe((list) => (afterFailure = list)).unsubscribe();
    store.activeTotal$.subscribe((t) => (totalAfterFailure = t)).unsubscribe();
    expect(afterFailure.length).toBe(2);
    expect(totalAfterFailure).toBe(2);
    expect(afterFailure.some((p) => p.id === target.id)).toBe(true);
  });

  it('reactively derives average price, rating, and stock breakdown for the active page', async () => {
    const stats = await firstValueFrom(store.dashboardStats$);
    expect(stats.averagePrice).toBe(225);
    expect(stats.averageRating).toBeCloseTo(4.7, 5);
    expect(stats.pageItemCount).toBe(2);
    expect(stats.inStockCount).toBe(2);
    expect(stats.lowStockCount).toBe(0);
    expect(stats.outOfStockCount).toBe(0);
  });
});
