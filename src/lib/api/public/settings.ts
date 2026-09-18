import type { PublicStoreSettings } from '@/types/api';

import { PUBLIC_CACHE_TAGS, PUBLIC_REVALIDATE_SECONDS } from '@/lib/cache/public-cache';
import { request } from '../api';

/**
 * Public store settings.
 *
 * The store name, contact details and currency appear on every storefront page, and
 * they change a few times a year. Caching them for the settings window means a
 * visitor never waits on the API for data that is identical for everyone; the admin
 * saving the form is what expires it early (see `lib/cache/public-cache.ts`).
 */
export const settingsApi = {
  get(): Promise<PublicStoreSettings> {
    return request<PublicStoreSettings>('/api/public/settings', {
      next: {
        revalidate: PUBLIC_REVALIDATE_SECONDS.settings,
        tags: [PUBLIC_CACHE_TAGS.settings],
      },
    });
  },
};
