import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import {
  CategoryItem,
  CategoryQueryParams,
  NewProductPayload,
  Product,
  ProductsApiResponse,
  SearchQueryParams,
} from '../models/catalog.models';

const FALLBACK_CATEGORIES: CategoryItem[] = [
  { slug: 'smartphones', name: 'Smartphones' },
  { slug: 'laptops', name: 'Laptops' },
  { slug: 'fragrances', name: 'Fragrances' },
];

const FALLBACK_PRODUCTS: Product[] = [
  {
    id: 1,
    title: 'iPhone 15 Pro',
    price: 999,
    stock: 24,
    category: 'smartphones',
    rating: 4.8,
    description: 'Flagship smartphone with titanium chassis.',
  },
  {
    id: 2,
    title: 'Galaxy S24',
    price: 799,
    stock: 15,
    category: 'smartphones',
    rating: 4.6,
    description: 'Compact flagship Android device.',
  },
  {
    id: 3,
    title: 'Pixel 9',
    price: 699,
    stock: 8,
    category: 'smartphones',
    rating: 4.5,
    description: 'Clean Android experience with computational camera.',
  },
  {
    id: 4,
    title: 'MacBook Air M3',
    price: 1199,
    stock: 12,
    category: 'laptops',
    rating: 4.9,
    description: 'Lightweight fanless laptop.',
  },
  {
    id: 5,
    title: 'ThinkPad X1 Carbon',
    price: 1399,
    stock: 5,
    category: 'laptops',
    rating: 4.7,
    description: 'Business ultrabook with durable carbon weave.',
  },
  {
    id: 6,
    title: 'Bleu de Parfum',
    price: 125,
    stock: 30,
    category: 'fragrances',
    rating: 4.4,
    description: 'Woody aromatic fragrance.',
  },
];

/**
 * Offline fallback data source used only when DummyJSON is unreachable (HTTP status 0).
 */
@Injectable({ providedIn: 'root' })
export class FallbackCatalogService {
  private readonly simulatedDelayMs = 150;

  getCategories(): Observable<CategoryItem[]> {
    return of([...FALLBACK_CATEGORIES]).pipe(delay(this.simulatedDelayMs));
  }

  getCategoryCount(slug: string): Observable<number> {
    const count = FALLBACK_PRODUCTS.filter((p) => p.category === slug).length;
    return of(count).pipe(delay(this.simulatedDelayMs));
  }

  getTotalProductCount(): Observable<number> {
    return of(FALLBACK_PRODUCTS.length).pipe(delay(this.simulatedDelayMs));
  }

  getCategoryProducts(params: CategoryQueryParams): Observable<ProductsApiResponse> {
    const filtered = FALLBACK_PRODUCTS.filter((p) => p.category === params.slug);
    const sorted = [...filtered].sort((a, b) => {
      const aVal = a[params.sortBy] ?? '';
      const bVal = b[params.sortBy] ?? '';
      const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      return params.order === 'asc' ? cmp : -cmp;
    });
    const paged = sorted.slice(params.skip, params.skip + params.limit);
    return of({
      products: paged,
      total: sorted.length,
      skip: params.skip,
      limit: params.limit,
    }).pipe(delay(this.simulatedDelayMs));
  }

  searchProducts(params: SearchQueryParams): Observable<ProductsApiResponse> {
    const q = params.query.trim().toLowerCase();
    const matched = q
      ? FALLBACK_PRODUCTS.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            (p.description?.toLowerCase().includes(q) ?? false),
        )
      : [];
    const paged = matched.slice(params.skip, params.skip + params.limit);
    return of({
      products: paged,
      total: matched.length,
      skip: params.skip,
      limit: params.limit,
    }).pipe(delay(this.simulatedDelayMs));
  }

  createProduct(payload: NewProductPayload): Observable<Product> {
    return of({
      id: 195,
      ...payload,
      rating: 4.5,
    }).pipe(delay(this.simulatedDelayMs));
  }

  updateProductStock(id: number | string, stock: number): Observable<Product> {
    const existing = FALLBACK_PRODUCTS.find((p) => p.id === id) ?? {
      id,
      title: 'Catalog Product',
      price: 0,
      stock,
      category: 'smartphones',
    };
    return of({ ...existing, stock }).pipe(delay(this.simulatedDelayMs));
  }

  deleteProduct(id: number | string): Observable<{ id: number | string; isDeleted: boolean }> {
    return of({ id, isDeleted: true }).pipe(delay(this.simulatedDelayMs));
  }
}
