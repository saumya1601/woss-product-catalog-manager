import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { apiErrorInterceptor } from '../interceptors/api-error.interceptor';
import { CatalogApiService } from './catalog-api.service';

describe('CatalogApiService', () => {
  let service: CatalogApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(CatalogApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches category count using limit=1 and extracts total', () => {
    let resolvedCount: number | undefined;

    service.getCategoryProductCount('smartphones').subscribe((count) => {
      resolvedCount = count;
    });

    const req = httpMock.expectOne(
      `${environment.apiBaseUrl}/products/category/smartphones?limit=1`,
    );
    expect(req.request.method).toBe('GET');
    req.flush({ products: [{ id: 1, title: 'Phone', price: 500, stock: 10, category: 'smartphones' }], total: 16, skip: 0, limit: 1 });

    expect(resolvedCount).toBe(16);
  });

  it('sends server-side pagination and sorting query params for category products', () => {
    service
      .getCategoryProducts({
        slug: 'laptops',
        limit: 8,
        skip: 16,
        sortBy: 'price',
        order: 'desc',
      })
      .subscribe();

    const req = httpMock.expectOne(
      `${environment.apiBaseUrl}/products/category/laptops?limit=8&skip=16&sortBy=price&order=desc`,
    );
    expect(req.request.method).toBe('GET');
    req.flush({ products: [], total: 0, skip: 16, limit: 8 });
  });

  it('sends server-side search query and pagination params', () => {
    service.searchProducts({ query: 'watch', limit: 8, skip: 8 }).subscribe();

    const req = httpMock.expectOne(
      `${environment.apiBaseUrl}/products/search?q=watch&limit=8&skip=8`,
    );
    expect(req.request.method).toBe('GET');
    req.flush({ products: [], total: 0, skip: 8, limit: 8 });
  });

  it('points requests to /http/500 when simulateFailure is enabled', () => {
    let errorMessage = '';
    service.updateProductStock(1, 0, true).subscribe({
      error: (err: Error) => {
        errorMessage = err.message;
      },
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/http/500`);
    expect(req.request.method).toBe('GET');
    req.flush({ message: 'Internal Server Error' }, { status: 500, statusText: 'Server Error' });

    expect(errorMessage).toContain('500');
  });
});
