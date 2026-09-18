import type { Category, CategoryOption, Paginated } from '@/types/api';

import { buildQuery, request, type QueryParams } from '../api';

/** Admin category management. */
export const categoriesApi = {
  list(query: {
    search?: string;
    isActive?: boolean;
    page?: number;
    pageSize?: number;
  }): Promise<Paginated<Category>> {
    return request(`/api/admin/categories${buildQuery(query as QueryParams)}`, {
      authenticated: true,
    });
  },

  /** Compact list for the product form's category picker. */
  options(): Promise<CategoryOption[]> {
    return request('/api/admin/categories/options', { authenticated: true });
  },

  create(body: Record<string, unknown>): Promise<Category> {
    return request('/api/admin/categories', { method: 'POST', body, authenticated: true });
  },

  update(id: string, body: Record<string, unknown>): Promise<Category> {
    return request(`/api/admin/categories/${id}`, { method: 'PATCH', body, authenticated: true });
  },

  remove(id: string): Promise<{ deleted: true; id: string }> {
    return request(`/api/admin/categories/${id}`, { method: 'DELETE', authenticated: true });
  },
};
