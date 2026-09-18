import { authApi } from './auth';
import { categoriesApi } from './categories';
import { expensesApi } from './expenses';
import { inventoryApi } from './inventory';
import { productsApi } from './products';
import { purchasesApi } from './purchases';
import { reportsApi } from './reports';
import { salesApi } from './sales';
import { settingsApi } from './settings';
import { suppliersApi } from './suppliers';
import { uploadsApi } from './uploads';

/**
 * Admin API surface.
 *
 * One file per domain, so a request has exactly one owner and two screens cannot
 * drift apart by each growing their own copy of the same endpoint. Each module is
 * a thin description of paths and payloads — the transport, error handling and
 * cache revalidation all live in `../api`, the single HTTP layer.
 *
 * Credentialed by construction: `authenticated: true` sends the HttpOnly session
 * cookie and echoes the CSRF token on writes. Public cache invalidation after a
 * write is handled by the NestJS `PublicCacheInterceptor`, which calls the
 * storefront's `/api/revalidate` endpoint with a shared secret — the frontend
 * never fires that call directly.
 *
 * Two ways to consume it, both backed by the same modules — no second
 * implementation either way:
 *
 *   • `import { productsApi } from '@/lib/api/admin'` — a domain object, which is
 *     what a file that touches one resource should use.
 *   • `adminApi.products` — the same objects under a namespaced aggregate, for
 *     screens that read across several resources and would otherwise need a wall
 *     of imports. It is an index over the modules below, nothing more.
 */
export { authApi, categoriesApi, expensesApi, inventoryApi, productsApi };
export { purchasesApi, reportsApi, salesApi, settingsApi, suppliersApi, uploadsApi };

export const adminApi = {
  auth: authApi,
  products: productsApi,
  categories: categoriesApi,
  suppliers: suppliersApi,
  inventory: inventoryApi,
  purchases: purchasesApi,
  sales: salesApi,
  expenses: expensesApi,
  reports: reportsApi,
  settings: settingsApi,
  uploads: uploadsApi,
} as const;
