import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { CatalogStoreService } from '../services/catalog-store.service';

/**
 * Prevents navigation to /categories/:slug when the category slug does not exist
 * in the server category catalog.
 */
export const validCategoryGuard: CanActivateFn = (route) => {
  const store = inject(CatalogStoreService);
  const router = inject(Router);
  const slug = route.paramMap.get('slug') ?? '';

  if (!slug) {
    store.setNavigationNotice('Please select a valid category.');
    return router.createUrlTree(['/categories']);
  }

  return store.ensureCategoriesLoaded().pipe(
    map((categories) => {
      if (categories.length === 0) {
        // Allow navigation if categories failed to preload so the detail view can display its error/retry state
        return true;
      }
      const exists = categories.some((category) => category.slug === slug);
      if (!exists) {
        store.setNavigationNotice(`Category "${slug}" was not found.`);
        return router.createUrlTree(['/categories']);
      }
      store.setNavigationNotice(null);
      return true;
    }),
  );
};
