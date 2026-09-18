import type { AdminStoreSettings } from '@/types/api';

import { request } from '../api';

/**
 * Admin store settings.
 *
 * The logo is uploaded through `uploads.image` and the returned
 * `{ imageUrl, publicId }` pair is saved here. The `publicId` is what lets the API
 * delete the superseded asset when the logo is replaced — and leaving it empty is
 * how an externally hosted logo is marked as "displayed, not owned".
 */
export const settingsApi = {
  get(): Promise<AdminStoreSettings> {
    return request('/api/admin/settings', { authenticated: true });
  },

  update(body: Record<string, unknown>): Promise<AdminStoreSettings> {
    return request('/api/admin/settings', { method: 'PATCH', body, authenticated: true });
  },
};
