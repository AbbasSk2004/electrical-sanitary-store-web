import type {
  Paginated,
  PublicProductDetail,
  PublicProductListItem,
} from '@/types/api';

import { PUBLIC_CACHE_TAGS, PUBLIC_REVALIDATE_SECONDS } from '@/lib/cache/public-cache';
import { buildQuery, pathSegment, request } from '../api';

/**
 * Public product reads.
 *
 * ## Paging is the server's job
 *
 * `list` sends `page`/`pageSize` and renders whatever `meta` comes back — the API
 * applies `skip`/`take` against the database. Nothing here fetches a whole table
 * to slice it in the browser, which is what keeps page 12 as cheap as page 1 and
 * keeps the catalogue crawlable (every page is a real URL with real HTML).
 *
 * ## Cache windows
 *
 * The catalogue is cached for a minute and tagged `products`, so an admin change
 * expires it immediately while an ordinary visitor never waits on the API. The
 * sitemap uses its own, much longer window — it is read by crawlers, not people.
 */

export interface PublicProductQuery {
  search?: string;
  categorySlug?: string;
  categoryId?: string;
  sort?: 'newest' | 'name' | 'price_asc' | 'price_desc';
  page?: number;
  pageSize?: number;
}

export const productsApi = {
  list(query: PublicProductQuery = {}): Promise<Paginated<PublicProductListItem>> {
    return request<Paginated<PublicProductListItem>>(
      `/api/public/products${buildQuery({ ...query })}`,
      {
        next: {
          revalidate: PUBLIC_REVALIDATE_SECONDS.catalogue,
          tags: [PUBLIC_CACHE_TAGS.products],
        },
      },
    );
  },

  /** `pathSegment` encodes the Arabic slug once — see its note in `../api`. */
  get(slug: string): Promise<PublicProductDetail> {
    return request<PublicProductDetail>(`/api/public/products/${pathSegment(slug)}`, {
      next: {
        revalidate: PUBLIC_REVALIDATE_SECONDS.catalogue,
        tags: [PUBLIC_CACHE_TAGS.products],
      },
    });
  },

  /**
   * Slugs for `sitemap.xml`.
   *
   * Narrow on purpose: no prices, no stock, no images — just what a sitemap needs
   * and a `lastModified` the crawler can compare.
   */
  sitemapEntries(): Promise<Array<{ slug: string; updatedAt: string }>> {
    return request<Array<{ slug: string; updatedAt: string }>>('/api/public/products/sitemap', {
      next: {
        revalidate: PUBLIC_REVALIDATE_SECONDS.sitemap,
        tags: [PUBLIC_CACHE_TAGS.products],
      },
    });
  },
};
