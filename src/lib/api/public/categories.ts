import type { PublicCategory } from '@/types/api';

import { PUBLIC_CACHE_TAGS, PUBLIC_REVALIDATE_SECONDS } from '@/lib/cache/public-cache';
import { pathSegment, request } from '../api';

/**
 * Public categories.
 *
 * Both reads carry the `categories` tag, so a category created, renamed or
 * deactivated in the admin expires them immediately rather than at the end of the
 * window. The same tag also covers the per-category product counts, which change
 * when a product moves between categories.
 */
export const categoriesApi = {
  list(): Promise<PublicCategory[]> {
    return request<PublicCategory[]>('/api/public/categories', {
      next: {
        revalidate: PUBLIC_REVALIDATE_SECONDS.settings,
        tags: [PUBLIC_CACHE_TAGS.categories],
      },
    });
  },

  /** `pathSegment` encodes the Arabic slug once — see its note in `../api`. */
  get(slug: string): Promise<PublicCategory> {
    return request<PublicCategory>(`/api/public/categories/${pathSegment(slug)}`, {
      next: {
        revalidate: PUBLIC_REVALIDATE_SECONDS.settings,
        tags: [PUBLIC_CACHE_TAGS.categories],
      },
    });
  },
};
