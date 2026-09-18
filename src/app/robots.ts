import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/env';

/**
 * `robots.txt`.
 *
 * The storefront is meant to be crawled; the back office is not. Two kinds of URL are
 * excluded, for different reasons:
 *
 *   • **`/admin`** — a courtesy, not a security control. The admin API answers 401 on
 *     its own and the pages render nothing without a session; keeping it out of the
 *     index simply means a search engine will never surface a login page for this shop.
 *   • **`/api`** — the app's own route handlers (session revalidation among them). They
 *     are not pages; there is nothing there for a crawler to index, and the endpoints
 *     that accept a POST must not be advertised.
 *
 * Nothing else is blocked: `/products`, `/categories`, their Arabic URLs and the assets
 * needed to render them all stay crawlable. Note that `robots.txt` is a request, not an
 * enforcement — the pages keep their own `noindex` where it matters, and the admin is
 * protected by authentication rather than by being unlisted.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/admin/', '/api/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
