import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

import {
  isPublicCacheTag,
  PUBLIC_CACHE_TAGS,
  type PublicCacheTag,
} from '@/lib/cache/public-cache';

/**
 * Expire public storefront cache entries after a backend mutation.
 *
 * ## Why this endpoint exists
 *
 * The public cache lives in the Next.js application (on Vercel in production).
 * The NestJS API writes rows but has no handle on that cache, so the two are
 * joined by one authenticated HTTP request made *from the backend* after a write
 * commits — never by asking the browser to do it. A browser-driven design would
 * fail in the actual deployment: the session cookie is scoped to the API's
 * origin, so a request from the page to the storefront's own origin carries no
 * credential at all.
 *
 * ## Why this cannot be abused
 *
 *   1. **A shared secret.** The request must carry the correct value in
 *      `X-Revalidate-Secret`. This value lives only in backend runtime
 *      environment and in this file — it never reaches the browser.
 *   2. **An explicit allow-list.** The tags in the body must come from
 *      `PUBLIC_CACHE_TAGS`. A caller cannot name an arbitrary tag, so this is
 *      not a "purge anything" endpoint even for someone who knows the secret.
 *   3. **No state is changed by a refused request.** Nothing here grants
 *      access or modifies data; a bad response changes no state.
 */

const REVALIDATE_SECRET = process.env.REVALIDATE_SECRET;

interface RevalidateBody {
  tags?: unknown;
}

/**
 * Only POST is accepted. GET and other methods are rejected before any
 * environment lookup — the secret is never read when the method is wrong,
 * which keeps the audit trail clean.
 */
export async function POST(incoming: Request): Promise<NextResponse> {
  if (!REVALIDATE_SECRET) {
    // In a misconfigured deployment the endpoint exists but is non-functional.
    // Returning 501 (not implemented) rather than 404 keeps the path visible
    // for debugging without pretending it is ready.
    return NextResponse.json({ message: 'Revalidation is not configured.' }, { status: 501 });
  }

  const provided = incoming.headers.get('X-Revalidate-Secret');
  if (!provided || provided !== REVALIDATE_SECRET) {
    return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });
  }

  let body: RevalidateBody;
  try {
    body = (await incoming.json()) as RevalidateBody;
  } catch {
    return NextResponse.json({ message: 'Body must be JSON.' }, { status: 400 });
  }

  const requested = body?.tags;
  if (
    !Array.isArray(requested) ||
    requested.length === 0 ||
    !requested.every(isPublicCacheTag)
  ) {
    return NextResponse.json({ message: 'Unknown cache tag.' }, { status: 400 });
  }

  for (const tag of requested as PublicCacheTag[]) {
    // `{ expire: 0 }` is Next 16's immediate expiration: the entry is expired, not
    // merely marked for background refresh, so the next visitor sees the new value.
    revalidateTag(tag, { expire: 0 });
  }

  if (
    requested.includes(PUBLIC_CACHE_TAGS.products) ||
    requested.includes(PUBLIC_CACHE_TAGS.categories)
  ) {
    // Expire the metadata route itself as well as its tagged catalogue reads.
    revalidatePath('/sitemap.xml');
  }

  return NextResponse.json({ revalidated: requested });
}

/** Any method other than POST is rejected before the secret is checked. */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ message: 'Method not allowed.' }, { status: 405 });
}
