export interface CategoryItem {
  slug: string;
  name: string;
  url?: string;
  count?: number;
}

export interface Product {
  id: number | string;
  title: string;
  price: number;
  stock: number;
  category: string;
  rating?: number;
  thumbnail?: string;
  description?: string;
  outOfStock?: boolean;
  isLocalOnly?: boolean;
}

export interface NewProductPayload {
  title: string;
  price: number;
  stock: number;
  category: string;
}

export interface ProductsApiResponse {
  products: Product[];
  total: number;
  skip: number;
  limit: number;
}

export type SortField = 'price' | 'rating' | 'title';
export type SortOrder = 'asc' | 'desc';

export interface CategoryQueryParams {
  slug: string;
  limit: number;
  skip: number;
  sortBy: SortField;
  order: SortOrder;
}

export interface SearchQueryParams {
  query: string;
  limit: number;
  skip: number;
}

export interface ActivePageSummary {
  source: 'category' | 'search';
  label: string;
  items: Product[];
}

export interface DashboardStats {
  totalCategories: number;
  totalProducts: number;
  lastViewLabel: string;
  lastViewSource: 'category' | 'search' | null;
  pageItemCount: number;
  averagePrice: number | null;
  averageRating: number | null;
  inStockCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  topCategories: CategoryItem[];
  wishlistCount: number;
}

export interface SortOption {
  label: string;
  sortBy: SortField;
  order: SortOrder;
}
