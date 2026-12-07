import { Routes } from '@angular/router';
import { validCategoryGuard } from './core/guards/valid-category.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    title: 'Dashboard — Product Catalog Manager',
  },
  {
    path: 'categories',
    loadComponent: () =>
      import('./features/categories/category-list/category-list.component').then(
        (m) => m.CategoryListComponent,
      ),
    title: 'Categories — Product Catalog Manager',
  },
  {
    path: 'categories/:slug',
    canActivate: [validCategoryGuard],
    loadComponent: () =>
      import('./features/categories/category-detail/category-detail.component').then(
        (m) => m.CategoryDetailComponent,
      ),
    title: 'Category Products — Product Catalog Manager',
  },
  {
    path: 'search',
    loadComponent: () =>
      import('./features/search/search.component').then((m) => m.SearchComponent),
    title: 'Search — Product Catalog Manager',
  },
  {
    path: 'wishlist',
    loadComponent: () =>
      import('./features/wishlist/wishlist.component').then((m) => m.WishlistComponent),
    title: 'Wishlist — Product Catalog Manager',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
