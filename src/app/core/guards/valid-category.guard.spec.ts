import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { Observable, firstValueFrom, isObservable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { validCategoryGuard } from './valid-category.guard';

describe('validCategoryGuard', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  async function runGuard(slug: string): Promise<boolean | UrlTree> {
    const route = {
      paramMap: {
        get: (key: string) => (key === 'slug' ? slug : null),
      },
    } as unknown as ActivatedRouteSnapshot;
    const state = {} as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() => validCategoryGuard(route, state));
    if (isObservable(result)) {
      return firstValueFrom(result as Observable<boolean | UrlTree>);
    }
    return result as boolean | UrlTree;
  }

  it('allows navigation when category slug exists in server list', async () => {
    const promise = runGuard('smartphones');

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/products/categories`);
    req.flush([{ slug: 'smartphones', name: 'Smartphones' }]);

    const countReq = httpMock.expectOne(
      `${environment.apiBaseUrl}/products/category/smartphones?limit=1`,
    );
    countReq.flush({ products: [], total: 10, skip: 0, limit: 1 });

    expect(await promise).toBe(true);
  });

  it('redirects to /categories when category slug does not exist', async () => {
    const promise = runGuard('non-existent-slug');

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/products/categories`);
    req.flush([{ slug: 'smartphones', name: 'Smartphones' }]);

    const countReq = httpMock.expectOne(
      `${environment.apiBaseUrl}/products/category/smartphones?limit=1`,
    );
    countReq.flush({ products: [], total: 10, skip: 0, limit: 1 });

    const outcome = await promise;
    expect(outcome instanceof UrlTree).toBe(true);
    expect((outcome as UrlTree).toString()).toBe('/categories');
  });
});
