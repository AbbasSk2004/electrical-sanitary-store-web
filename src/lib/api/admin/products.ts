import type {
  Paginated,
  ProductDetail,
  ProductImage,
  ProductListItem,
  ProductOption,
} from '@/types/api';

import { buildQuery, request, type QueryParams } from '../api';

/**
 * Admin product management, including its images.
 *
 * Images are a two-step conversation by design: `uploads.image` stores a file and
 * answers with its URL and provider id, then `addImage`/`replaceImage` attaches
 * that pair to a product. Splitting it that way is what lets a product be created
 * first and its image attached afterwards — and what lets an image be attached by
 * plain URL, with no upload at all.
 */
export const productsApi = {
  list(query: {
    search?: string;
    categoryId?: string;
    isActive?: boolean;
    stockStatus?: string;
    sortBy?: string;
    sortOrder?: string;
    page?: number;
    pageSize?: number;
  }): Promise<Paginated<ProductListItem>> {
    return request(`/api/admin/products${buildQuery(query as QueryParams)}`, {
      authenticated: true,
    });
  },

  options(search?: string, includeInactive = false): Promise<ProductOption[]> {
    return request(`/api/admin/products/options${buildQuery({ search, includeInactive })}`, {
      authenticated: true,
    });
  },

  get(id: string): Promise<ProductDetail> {
    return request(`/api/admin/products/${id}`, { authenticated: true });
  },

  create(body: Record<string, unknown>): Promise<ProductDetail> {
    return request('/api/admin/products', { method: 'POST', body, authenticated: true });
  },

  update(id: string, body: Record<string, unknown>): Promise<ProductDetail> {
    return request(`/api/admin/products/${id}`, { method: 'PATCH', body, authenticated: true });
  },

  remove(id: string): Promise<{ deleted: true; id: string }> {
    return request(`/api/admin/products/${id}`, { method: 'DELETE', authenticated: true });
  },

  /**
   * Attach an image.
   *
   * `publicId` is the provider's identifier for a Cloudinary-hosted file, and is
   * what allows the asset to be deleted later. It is omitted for an external URL —
   * an image hosted elsewhere is displayed, never deleted.
   */
  addImage(
    id: string,
    body: { imageUrl: string; publicId?: string; isPrimary?: boolean },
  ): Promise<ProductImage> {
    return request(`/api/admin/products/${id}/images`, {
      method: 'POST',
      body,
      authenticated: true,
    });
  },

  /** Swap an image's file, keeping its slot. The old asset is deleted server-side. */
  replaceImage(
    id: string,
    imageId: string,
    body: { imageUrl: string; publicId?: string },
  ): Promise<ProductImage> {
    return request(`/api/admin/products/${id}/images/${imageId}`, {
      method: 'PUT',
      body,
      authenticated: true,
    });
  },

  reorderImages(id: string, imageIds: string[]): Promise<ProductImage[]> {
    return request(`/api/admin/products/${id}/images/order`, {
      method: 'PUT',
      body: { imageIds },
      authenticated: true,
    });
  },

  updateImage(
    id: string,
    imageId: string,
    body: { sortOrder?: number; isPrimary?: boolean },
  ): Promise<ProductImage> {
    return request(`/api/admin/products/${id}/images/${imageId}`, {
      method: 'PATCH',
      body,
      authenticated: true,
    });
  },

  removeImage(id: string, imageId: string): Promise<{ deleted: true; id: string }> {
    return request(`/api/admin/products/${id}/images/${imageId}`, {
      method: 'DELETE',
      authenticated: true,
    });
  },
};
