/**
 * The store logo, sized for the places that are not the page.
 *
 * The browser tab and a social card each need a small square; the uploaded logo is a
 * wide image kept at up to 1600px with its aspect ratio intact (`c_limit`, see the
 * backend's `image-storage.service.ts`) — right for the header, wrong for both. Asking
 * Cloudinary for the square rendering is a URL edit: no second upload, no build step,
 * nothing extra stored.
 *
 * Only `res.cloudinary.com` is transformed. The admin may paste a logo hosted anywhere,
 * and no other host understands Cloudinary's syntax, so those URLs pass through
 * untouched.
 */

const CLOUDINARY_HOST = 'res.cloudinary.com';

/** Where a Cloudinary image delivery URL stops describing transformations. */
const DELIVERY_PREFIX = '/image/upload/';

/** `v1758123456` — the segment dividing a transformation chain from the asset's path. */
const VERSION_SEGMENT = /^v\d+$/;

/**
 * Insert a transformation at the **end** of whatever chain the URL already carries.
 *
 * Position matters. Cloudinary applies a chain left to right, and the stored URL already
 * asks for `f_auto` — so a transformation inserted *before* it would have its `f_png`
 * overridden, and the icon would arrive as WebP or AVIF depending on the browser. The
 * end of the chain is the only position where this request is the last word.
 *
 * The version segment is the anchor because it is what separates the chain from the
 * asset's own path. A URL without one cannot be placed correctly, so it is returned
 * unchanged rather than guessed at.
 */
function withTransformation(url: string, transform: string): string {
  let hostname: string;

  try {
    hostname = new URL(url).hostname;
  } catch {
    return url;
  }

  if (hostname !== CLOUDINARY_HOST) {
    return url;
  }

  const marker = url.indexOf(DELIVERY_PREFIX);
  if (marker === -1) {
    return url;
  }

  const assetStart = marker + DELIVERY_PREFIX.length;
  const segments = url.slice(assetStart).split('/');

  const versionIndex = segments.findIndex((segment) => VERSION_SEGMENT.test(segment));
  if (versionIndex === -1) {
    return url;
  }

  segments.splice(versionIndex, 0, transform);

  return url.slice(0, assetStart) + segments.join('/');
}

/**
 * A square, padded PNG rendering of the logo, for `<link rel="icon">`.
 *
 * `c_pad` rather than `c_fill`: cropping a wide wordmark to a square is as likely to cut
 * the name off as to enlarge it, and the tab is the store's only mark there.
 */
export function getFaviconUrl(logoUrl?: string | null, size = 64): string | undefined {
  if (!logoUrl) {
    return undefined;
  }

  return withTransformation(logoUrl, `c_pad,b_transparent,w_${size},h_${size},f_png,q_auto`);
}

/**
 * The logo fitted into Open Graph's 1200×630 frame.
 *
 * Open Graph has no transparency to composite onto — every client draws the card on its
 * own background — so this one is padded onto white.
 */
export function getSocialImageUrl(logoUrl?: string | null): string | undefined {
  if (!logoUrl) {
    return undefined;
  }

  return withTransformation(logoUrl, 'c_pad,b_white,w_1200,h_630,f_png,q_auto');
}
