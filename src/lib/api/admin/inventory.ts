import type {
  AdjustmentResult,
  InventorySummary,
  Paginated,
  StockMovement,
  StockOverviewItem,
} from '@/types/api';

import { buildQuery, request, type QueryParams } from '../api';

/** Admin inventory: stock levels, the movement ledger, and adjustments. */
export const inventoryApi = {
  stock(query: {
    search?: string;
    categoryId?: string;
    stockStatus?: string;
    includeInactive?: boolean;
    page?: number;
    pageSize?: number;
  }): Promise<Paginated<StockOverviewItem>> {
    return request(`/api/admin/inventory${buildQuery(query as QueryParams)}`, {
      authenticated: true,
    });
  },

  stockItem(productId: string): Promise<StockOverviewItem> {
    return request(`/api/admin/inventory/${productId}`, { authenticated: true });
  },

  summary(): Promise<InventorySummary> {
    return request('/api/admin/inventory/summary', { authenticated: true });
  },

  movements(query: {
    productId?: string;
    type?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  }): Promise<Paginated<StockMovement>> {
    return request(`/api/admin/inventory/movements${buildQuery(query as QueryParams)}`, {
      authenticated: true,
    });
  },

  adjust(body: {
    productId: string;
    countedQuantity: number;
    reason: string;
  }): Promise<AdjustmentResult> {
    return request('/api/admin/inventory/adjustments', {
      method: 'POST',
      body,
      authenticated: true,
    });
  },
};
