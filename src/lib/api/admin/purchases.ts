import type {
  Paginated,
  PurchaseCreationResult,
  PurchaseDetail,
  PurchaseListItem,
  PurchaseReturnDetail,
  PurchaseReturnSummary,
} from '@/types/api';

import { buildQuery, request, type QueryParams } from '../api';

/** Admin purchasing: purchases and goods returned to suppliers. */
export const purchasesApi = {
  list(query: {
    supplierId?: string;
    productId?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  }): Promise<Paginated<PurchaseListItem>> {
    return request(`/api/admin/purchases${buildQuery(query as QueryParams)}`, {
      authenticated: true,
    });
  },

  get(id: string): Promise<PurchaseDetail> {
    return request(`/api/admin/purchases/${id}`, { authenticated: true });
  },

  create(body: Record<string, unknown>): Promise<PurchaseCreationResult> {
    return request('/api/admin/purchases', { method: 'POST', body, authenticated: true });
  },

  createReturn(purchaseId: string, body: Record<string, unknown>): Promise<PurchaseReturnDetail> {
    return request(`/api/admin/purchases/${purchaseId}/returns`, {
      method: 'POST',
      body,
      authenticated: true,
    });
  },

  returns(query: {
    supplierId?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  }): Promise<Paginated<PurchaseReturnSummary>> {
    return request(`/api/admin/purchases/returns${buildQuery(query as QueryParams)}`, {
      authenticated: true,
    });
  },
};
