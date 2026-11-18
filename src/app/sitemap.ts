import type { MetadataRoute } from 'next';

import { categoriesApi, productsApi } from '@/lib/api/public';
import { SITE_URL } from '@/lib/env';

// Render XML per request so Vercel cannot retain a separate stale metadata
// response. Product/category fetches keep their explicit 86400-second tags.
export const revalidate = 0;

/**
 * `sitemap.xml`.
 *
 * Built from the live catalogue, so a product the owner adds appears to crawlers
 * without anyone remembering to update a file. The XML is rendered per request
 * from cached public reads (see `lib/api/public/`); only expired or invalidated
 * fetch entries contact the backend.
 *
 * ## Only public, indexable routes
 *
 * The storefront's canonical pages: home, the catalogue, the category index, one
 * entry per category, one per product, and contact. `/admin`, the login screen, the
 * API routes and the revalidation endpoint are deliberately absent — a sitemap is a
 * list of pages you *want* indexed.
 *
 * ## Arabic slugs are encoded once
 *
 * A slug from the database is decoded text (`قاطع-أحادي`). A `<loc>` is a URL, so the
 * path segment is percent-encoded exactly once here. Encoding it twice — or letting a
 * second layer encode what is already encoded — is what turns a working Arabic URL
 * into a 404, which is precisely the defect this shop hit before.
 *
 * If the API is unreachable the static pages are still returned — a sitemap missing
 * its product URLs is a degraded sitemap, whereas a sitemap that fails to build would
 * take the whole route down.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/products`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/categories`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE_URL}/contact`, changeFrequency: 'monthly', priority: 0.5 },
  ];

  try {
    const [products, categories] = await Promise.all([
      productsApi.sitemapEntries(),
      categoriesApi.list(),
    ]);

    return [
      ...staticRoutes,
      ...categories.map((category) => ({
        url: `${SITE_URL}/categories/${encodeURIComponent(category.slug)}`,
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      })),
      ...products.map((product) => ({
        url: `${SITE_URL}/products/${encodeURIComponent(product.slug)}`,
        lastModified: new Date(product.updatedAt),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
