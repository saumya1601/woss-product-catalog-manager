# Product Catalog Manager

An Angular standalone application backed by the [DummyJSON Products API](https://dummyjson.com/docs/products) featuring server-driven pagination and sorting, debounced full-text search, optimistic updates with rollback, and reactive dashboard statistics.

## Setup & Run Instructions

### Prerequisites
- Node.js (v20+ recommended) & npm
- Angular CLI (`@angular/cli` v22)

### Environment Variables
Copy `.env.example` if you adapt the configuration for your environment:
```bash
cp .env.example .env
```
The API base URL is configured in `src/environments/environment.ts` (`https://dummyjson.com`). No authentication key is required.

### Install & Run
```bash
npm install
npm start
```
Open `http://localhost:4200/` in your browser.

### Build & Unit Tests
```bash
npm run build
npm test
```

---

## Architecture & Design Decisions

### 1. Component Architecture (Smart vs. Presentational + DRY)
- **Smart Container Views** (`src/app/features/`):
  - `DashboardComponent` (`/`): Subscribes to reactive derived catalog statistics (`dashboardStats$`) and triggers light `limit=1` summary calls.
  - `CategoryListComponent` (`/categories`): Renders server categories with per-category product counts fetched via `GET /products/category/:slug?limit=1`.
  - `CategoryDetailComponent` (`/categories/:slug`, protected by `validCategoryGuard`): Drives server-side pagination and sorting (`limit`, `skip`, `sortBy`, `order`) via `switchMap`, plus product creation.
  - `SearchComponent` (`/search`): Debounced (`debounceTime(350)`) full-text server search (`GET /products/search?q=...&limit=...&skip=...`) using `switchMap` cancellation.
  - `WishlistComponent` (`/wishlist`): Optional client-side favorites view backed by shared store state.
- **Reusable Presentational Components** (`src/app/shared/components/`):
  - `ProductGridComponent`, `ProductCardComponent`, `StockPriceBadgeComponent`, `PaginationComponent`, `SortDropdownComponent`, `ConfirmDialogComponent`, `ProductFormComponent`, `LoadingSpinnerComponent`, and `ErrorBannerComponent`.
  - All shared components use signal `input()` / `output()` and `ChangeDetectionStrategy.OnPush`, with zero coupling to services so they are reused identically across Category Detail, Search, and Wishlist.

### 2. State Management & RxJS Composition
- **Dedicated `CatalogStoreService`** (`BehaviorSubject` + RxJS operators) manages shared state across views:
  - Reconciles DummyJSON's non-persistent writes (`POST /products/add`, `PATCH /products/:id`, `DELETE /products/:id`) with server-fetched pages.
  - **Duplicate-ID Trap**: Generates unique client-side IDs (`local-<seq>-<uuid>`) for created products instead of keying off DummyJSON's static returned `id` (`195`).
  - **Race Conditions & State Reset**: `CategoryDetailComponent` and `SearchComponent` combine route/filter/page/sort changes into an atomic query stream piped through `switchMap`, resetting `skip = 0` whenever category, sort, or search query changes.
  - **Optimistic Updates with Rollback**: Toggling "Out of Stock" or deleting a product updates the UI immediately, snapshots prior state, and rolls back with a user-facing error banner if the HTTP call fails (testable via the header **"Simulate API failure"** toggle wired to `https://dummyjson.com/http/500`).
- **Centralized Error Normalization**: `apiErrorInterceptor` (`HttpInterceptorFn`) normalizes HTTP errors without swallowing them so store rollbacks execute reliably.
- **Offline Fallback**: `FallbackCatalogService` activates only on genuine network reachability errors (`HTTP status 0`) with simulated RxJS `delay(150)`.

### 3. Styling Choice
- **Plain CSS with CSS Custom Properties** (`src/styles.css` + component stylesheets): Chosen over heavy component libraries to keep bundle size small, avoid third-party style overrides, and maintain clear, inspectable design tokens (`--color-*`, `--radius-*`, `--shadow-*`) with keyboard `:focus-visible` accessibility support.

---

## What I Would Improve With More Time
- Persist wishlist items and local session creations/overrides to `localStorage` or IndexedDB across hard browser refreshes.
- Add a product detail modal/route (`/products/:id`) backed by `GET /products/:id` with image gallery and customer reviews.
- Add end-to-end tests (Playwright) covering rapid category/sort switching and optimistic rollback flows against mocked network responses.
