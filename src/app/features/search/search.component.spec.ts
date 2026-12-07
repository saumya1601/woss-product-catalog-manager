import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { SearchComponent } from './search.component';

describe('SearchComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [SearchComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.useRealTimers();
  });

  it('debounces search input, cancels stale requests via switchMap, and resets skip on query change', async () => {
    const fixture = TestBed.createComponent(SearchComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    // First query: "phone"
    component.searchControl.setValue('phone');
    vi.advanceTimersByTime(350);

    const req1 = httpMock.expectOne(
      `${environment.apiBaseUrl}/products/search?q=phone&limit=${environment.defaultPageSize}&skip=0`,
    );

    // Move to page 2 before changing query
    component.onPageChange(environment.defaultPageSize);
    expect(req1.cancelled).toBe(true);

    const reqPage2 = httpMock.expectOne(
      `${environment.apiBaseUrl}/products/search?q=phone&limit=${environment.defaultPageSize}&skip=${environment.defaultPageSize}`,
    );

    // Rapidly type a new query "laptop" before page 2 resolves
    component.searchControl.setValue('laptop');
    vi.advanceTimersByTime(350);
    expect(reqPage2.cancelled).toBe(true);

    // Must reset skip back to 0 for the new query
    const req2 = httpMock.expectOne(
      `${environment.apiBaseUrl}/products/search?q=laptop&limit=${environment.defaultPageSize}&skip=0`,
    );
    req2.flush({
      products: [{ id: 55, title: 'Pro Laptop', price: 1299, stock: 4, category: 'laptops' }],
      total: 1,
      skip: 0,
      limit: environment.defaultPageSize,
    });

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Pro Laptop');
  });
});
