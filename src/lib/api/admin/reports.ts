import type {
  DashboardReport,
  ExpenseReport,
  InventoryReport,
  ProfitReport,
  PurchaseReport,
  SalesReport,
} from '@/types/api';

import { buildQuery, request, type QueryParams } from '../api';

/**
 * Admin reports.
 *
 * All reads: they are aggregate views of data that is already written, so nothing
 * here is cached client-side beyond TanStack Query's in-memory default, and none
 * of them invalidates anything.
 */
export const reportsApi = {
  dashboard(query: {
    from: string;
    to: string;
    chartFrom: string;
    chartTo: string;
    utcOffsetMinutes?: number;
  }): Promise<DashboardReport> {
    return request(`/api/admin/reports/dashboard${buildQuery(query as unknown as QueryParams)}`, {
      authenticated: true,
    });
  },

  profit(query: { from?: string; to?: string }): Promise<ProfitReport> {
    return request(`/api/admin/reports/profit${buildQuery(query as QueryParams)}`, {
      authenticated: true,
    });
  },

  sales(query: { from?: string; to?: string; utcOffsetMinutes?: number }): Promise<SalesReport> {
    return request(`/api/admin/reports/sales${buildQuery(query as unknown as QueryParams)}`, {
      authenticated: true,
    });
  },

  purchases(query: {
    from?: string;
    to?: string;
    utcOffsetMinutes?: number;
  }): Promise<PurchaseReport> {
    return request(`/api/admin/reports/purchases${buildQuery(query as unknown as QueryParams)}`, {
      authenticated: true,
    });
  },

  inventory(query: { from?: string; to?: string }): Promise<InventoryReport> {
    return request(`/api/admin/reports/inventory${buildQuery(query as QueryParams)}`, {
      authenticated: true,
    });
  },

  expenses(query: {
    from?: string;
    to?: string;
    utcOffsetMinutes?: number;
  }): Promise<ExpenseReport> {
    return request(`/api/admin/reports/expenses${buildQuery(query as unknown as QueryParams)}`, {
      authenticated: true,
    });
  },
};
