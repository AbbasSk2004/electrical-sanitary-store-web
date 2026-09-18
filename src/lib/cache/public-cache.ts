/**
 * The public cache policy, as the storefront uses it.
 *
 * ## Why the tags live here
 *
 * The storefront's cached reads (see `lib/api/public/`) declare which Next.js
 * cache tag each fetch carries. The revalidation endpoint refuses anything that
 * is not one of these values, so the tags form an explicit contract between
 * the two sides: the frontend declares what it caches, the endpoint validates
 * against the same list.
 *
 * ## The three tags
 *
 *   • `settings`  — store name, tagline, address, phone, WhatsApp number,
 *                   opening hours. Changes rarely; cached five minutes.
 *   • `categories` — the category list and each category page (both include
 *                   product counts). Also rarely changed.
 *   • `products`   — product listings, product detail pages, availability,
 *                   and the sitemap's product slugs. Cached one minute so a
 *                   price or stock edit appears promptly.
 *
 * The actual invalidation after a write is triggered by the NestJS backend
 * (`PublicCacheInterceptor`), which calls the storefront's `/api/revalidate`
 * endpoint with the correct tag list. The frontend never fires that call itself.
 */

/** The tags attached to the storefront's cached reads. */
export const PUBLIC_CACHE_TAGS = {
  /** Store name, tagline, address, phone, WhatsApp number, opening hours. */
  settings: 'settings',
  /** The category list and each category page (both include product counts). */
  categories: 'categories',
  /** Product listings, product pages, availability, and the sitemap's product slugs. */
  products: 'products',
} as const;

export type PublicCacheTag = (typeof PUBLIC_CACHE_TAGS)[keyof typeof PUBLIC_CACHE_TAGS];

export const ALL_PUBLIC_CACHE_TAGS: readonly PublicCacheTag[] = Object.values(PUBLIC_CACHE_TAGS);

export function isPublicCacheTag(value: unknown): value is PublicCacheTag {
  return typeof value === 'string' && (ALL_PUBLIC_CACHE_TAGS as readonly string[]).includes(value);
}

/**
 * How long each kind of public read is served from cache.
 *
 * The trade-off is explicit: a product deactivated in the admin can remain on
 * the storefront for up to a minute. That is the correct side to err on for a
 * shop — the alternative is that every customer view waits on the database.
 * Targeted invalidation (triggered by the backend after each write) is what
 * makes the owner's own edits appear immediately.
 */
export const PUBLIC_REVALIDATE_SECONDS = {
  /** Settings and categories: rarely changed, rendered on every page. */
  settings: 300,
  /** Products: a price or stock change should appear promptly. */
  catalogue: 60,
  /** The sitemap: read by crawlers, not people. */
  sitemap: 3600,
} as const;
