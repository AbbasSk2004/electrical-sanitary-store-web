import type {
  Paginated,
  SaleCreationResult,
  SaleDetail,
  SaleListItem,
  SaleReturnDetail,
  SaleReturnSummary,
} from '@/types/api';

import { buildQuery, request, type QueryParams } from '../api';

/** Admin sales: sales and customer returns. */
export const salesApi = {
  list(query: {
    productId?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  }): Promise<Paginated<SaleListItem>> {
    return request(`/api/admin/sales${buildQuery(query as QueryParams)}`, { authenticated: true });
  },

  get(id: string): Promise<SaleDetail> {
    return request(`/api/admin/sales/${id}`, { authenticated: true });
  },

  create(body: Record<string, unknown>): Promise<SaleCreationResult> {
    return request('/api/admin/sales', { method: 'POST', body, authenticated: true });
  },

  createReturn(saleId: string, body: Record<string, unknown>): Promise<SaleReturnDetail> {
    return request(`/api/admin/sales/${saleId}/returns`, {
      method: 'POST',
      body,
      authenticated: true,
    });
  },

  returns(query: {
    productId?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  }): Promise<Paginated<SaleReturnSummary>> {
    return request(`/api/admin/sales/returns${buildQuery(query as QueryParams)}`, {
      authenticated: true,
    });
  },
};
