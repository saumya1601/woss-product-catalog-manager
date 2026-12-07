import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FallbackCatalogService } from '../data/fallback-catalog.data';
import {
  CategoryItem,
  CategoryQueryParams,
  NewProductPayload,
  Product,
  ProductsApiResponse,
  SearchQueryParams,
} from '../models/catalog.models';

@Injectable({ providedIn: 'root' })
export class CatalogApiService {
  private readonly http = inject(HttpClient);
  private readonly fallback = inject(FallbackCatalogService);
  private readonly baseUrl = environment.apiBaseUrl;

  getCategories(simulateFailure = false): Observable<CategoryItem[]> {
    if (simulateFailure) {
      return this.triggerSimulatedFailure<CategoryItem[]>();
    }
    return this.http
      .get<CategoryItem[]>(`${this.baseUrl}/products/categories`)
      .pipe(catchError((err) => this.handleOfflineFallback(err, () => this.fallback.getCategories())));
  }

  getCategoryProductCount(slug: string, simulateFailure = false): Observable<number> {
    if (simulateFailure) {
      return this.triggerSimulatedFailure<number>();
    }
    const params = new HttpParams().set('limit', '1');
    return this.http
      .get<ProductsApiResponse>(`${this.baseUrl}/products/category/${encodeURIComponent(slug)}`, {
        params,
      })
      .pipe(
        map((res) => res.total),
        catchError((err) =>
          this.handleOfflineFallback(err, () => this.fallback.getCategoryCount(slug)),
        ),
      );
  }

  getTotalProductCount(simulateFailure = false): Observable<number> {
    if (simulateFailure) {
      return this.triggerSimulatedFailure<number>();
    }
    const params = new HttpParams().set('limit', '1');
    return this.http.get<ProductsApiResponse>(`${this.baseUrl}/products`, { params }).pipe(
      map((res) => res.total),
      catchError((err) =>
        this.handleOfflineFallback(err, () => this.fallback.getTotalProductCount()),
      ),
    );
  }

  getCategoryProducts(
    query: CategoryQueryParams,
    simulateFailure = false,
  ): Observable<ProductsApiResponse> {
    if (simulateFailure) {
      return this.triggerSimulatedFailure<ProductsApiResponse>();
    }
    const params = new HttpParams()
      .set('limit', String(query.limit))
      .set('skip', String(query.skip))
      .set('sortBy', query.sortBy)
      .set('order', query.order);

    return this.http
      .get<ProductsApiResponse>(
        `${this.baseUrl}/products/category/${encodeURIComponent(query.slug)}`,
        { params },
      )
      .pipe(
        catchError((err) =>
          this.handleOfflineFallback(err, () => this.fallback.getCategoryProducts(query)),
        ),
      );
  }

  searchProducts(
    query: SearchQueryParams,
    simulateFailure = false,
  ): Observable<ProductsApiResponse> {
    if (simulateFailure) {
      return this.triggerSimulatedFailure<ProductsApiResponse>();
    }
    const params = new HttpParams()
      .set('q', query.query)
      .set('limit', String(query.limit))
      .set('skip', String(query.skip));

    return this.http
      .get<ProductsApiResponse>(`${this.baseUrl}/products/search`, { params })
      .pipe(
        catchError((err) =>
          this.handleOfflineFallback(err, () => this.fallback.searchProducts(query)),
        ),
      );
  }

  getProductById(id: number | string, simulateFailure = false): Observable<Product> {
    if (simulateFailure) {
      return this.triggerSimulatedFailure<Product>();
    }
    return this.http.get<Product>(`${this.baseUrl}/products/${encodeURIComponent(String(id))}`);
  }

  createProduct(payload: NewProductPayload, simulateFailure = false): Observable<Product> {
    if (simulateFailure) {
      return this.triggerSimulatedFailure<Product>();
    }
    return this.http
      .post<Product>(`${this.baseUrl}/products/add`, payload)
      .pipe(
        catchError((err) =>
          this.handleOfflineFallback(err, () => this.fallback.createProduct(payload)),
        ),
      );
  }

  updateProductStock(
    id: number | string,
    stock: number,
    simulateFailure = false,
  ): Observable<Product> {
    if (simulateFailure) {
      return this.triggerSimulatedFailure<Product>();
    }
    return this.http
      .patch<Product>(`${this.baseUrl}/products/${encodeURIComponent(String(id))}`, { stock })
      .pipe(
        catchError((err) =>
          this.handleOfflineFallback(err, () => this.fallback.updateProductStock(id, stock)),
        ),
      );
  }

  deleteProduct(
    id: number | string,
    simulateFailure = false,
  ): Observable<{ id: number | string; isDeleted?: boolean }> {
    if (simulateFailure) {
      return this.triggerSimulatedFailure<{ id: number | string; isDeleted?: boolean }>();
    }
    return this.http
      .delete<{ id: number | string; isDeleted?: boolean }>(
        `${this.baseUrl}/products/${encodeURIComponent(String(id))}`,
      )
      .pipe(
        catchError((err) =>
          this.handleOfflineFallback(err, () => this.fallback.deleteProduct(id)),
        ),
      );
  }

  /**
   * Calls DummyJSON's HTTP 500 mock endpoint to deterministically trigger an HTTP error
   * for testing error states and optimistic rollbacks.
   */
  private triggerSimulatedFailure<T>(): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}/http/500`);
  }

  private handleOfflineFallback<T>(
    error: unknown,
    fallbackFn: () => Observable<T>,
  ): Observable<T> {
    const message = error instanceof Error ? error.message : '';
    if (message.startsWith('Network error:')) {
      return fallbackFn();
    }
    return throwError(() => (error instanceof Error ? error : new Error('API request failed.')));
  }
}
