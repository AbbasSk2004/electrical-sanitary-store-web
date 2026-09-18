import type { Paginated, Supplier, SupplierOption } from '@/types/api';

import { buildQuery, request, type QueryParams } from '../api';

/** Admin supplier management. */
export const suppliersApi = {
  list(query: {
    search?: string;
    isActive?: boolean;
    page?: number;
    pageSize?: number;
  }): Promise<Paginated<Supplier>> {
    return request(`/api/admin/suppliers${buildQuery(query as QueryParams)}`, {
      authenticated: true,
    });
  },

  options(): Promise<SupplierOption[]> {
    return request('/api/admin/suppliers/options', { authenticated: true });
  },

  create(body: Record<string, unknown>): Promise<Supplier> {
    return request('/api/admin/suppliers', { method: 'POST', body, authenticated: true });
  },

  update(id: string, body: Record<string, unknown>): Promise<Supplier> {
    return request(`/api/admin/suppliers/${id}`, { method: 'PATCH', body, authenticated: true });
  },

  remove(id: string): Promise<{ deleted: true; id: string }> {
    return request(`/api/admin/suppliers/${id}`, { method: 'DELETE', authenticated: true });
  },
};
