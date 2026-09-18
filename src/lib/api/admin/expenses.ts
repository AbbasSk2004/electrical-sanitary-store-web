import type { Expense, ExpenseCategory, Paginated } from '@/types/api';

import { buildQuery, request, type QueryParams } from '../api';

/** Admin expenses: operating costs and their categories. */
export const expensesApi = {
  list(query: {
    expenseCategoryId?: string;
    search?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  }): Promise<Paginated<Expense>> {
    return request(`/api/admin/expenses${buildQuery(query as QueryParams)}`, {
      authenticated: true,
    });
  },

  get(id: string): Promise<Expense> {
    return request(`/api/admin/expenses/${id}`, { authenticated: true });
  },

  create(body: Record<string, unknown>): Promise<Expense> {
    return request('/api/admin/expenses', { method: 'POST', body, authenticated: true });
  },

  update(id: string, body: Record<string, unknown>): Promise<Expense> {
    return request(`/api/admin/expenses/${id}`, { method: 'PATCH', body, authenticated: true });
  },

  remove(id: string): Promise<{ deleted: true; id: string }> {
    return request(`/api/admin/expenses/${id}`, { method: 'DELETE', authenticated: true });
  },

  categories(): Promise<ExpenseCategory[]> {
    return request('/api/admin/expenses/categories', { authenticated: true });
  },

  createCategory(body: { name: string }): Promise<ExpenseCategory> {
    return request('/api/admin/expenses/categories', {
      method: 'POST',
      body,
      authenticated: true,
    });
  },

  removeCategory(id: string): Promise<{ deleted: true; id: string }> {
    return request(`/api/admin/expenses/categories/${id}`, {
      method: 'DELETE',
      authenticated: true,
    });
  },
};
