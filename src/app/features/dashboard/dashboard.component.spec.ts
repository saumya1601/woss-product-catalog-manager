import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { CatalogStoreService } from '../../core/services/catalog-store.service';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('displays reactive totals and derived price/rating stats', async () => {
    const store = TestBed.inject(CatalogStoreService);
    store.setActiveServerPage({
      source: 'category',
      label: 'Category: fragrances',
      categorySlug: 'fragrances',
      skip: 0,
      serverTotal: 2,
      serverProducts: [
        { id: 1, title: 'Amber', price: 100, stock: 5, category: 'fragrances', rating: 4.0 },
        { id: 2, title: 'Cedar', price: 200, stock: 3, category: 'fragrances', rating: 5.0 },
      ],
    });

    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const categoriesReq = httpMock.expectOne(`${environment.apiBaseUrl}/products/categories`);
    categoriesReq.flush([{ slug: 'fragrances', name: 'Fragrances' }]);

    const totalReq = httpMock.expectOne(`${environment.apiBaseUrl}/products?limit=1`);
    totalReq.flush({ products: [], total: 194, skip: 0, limit: 1 });

    const countReq = httpMock.expectOne(
      `${environment.apiBaseUrl}/products/category/fragrances?limit=1`,
    );
    countReq.flush({ products: [], total: 5, skip: 0, limit: 1 });

    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('194');
    expect(text).toContain('$150.00');
    expect(text).toContain('4.50');
    expect(text).toContain('Category: fragrances');
  });
});
