/**
 * Frontend environment contract.
 *
 * ## Why the values are read as literals
 *
 * `process.env.NEXT_PUBLIC_API_URL` is replaced with the actual string by the
 * Next.js compiler when it bundles client code. A *dynamic* lookup such as
 * `process.env[name]` or `process.env['NEXT_PUBLIC_' + suffix]` is **not**
 * replaced, so it evaluates to `undefined` in the browser — a bug that only shows
 * up in a production build and only for client components. Every public variable
 * is therefore read once, by name, as a literal.
 *
 * ## Why there are no fallbacks
 *
 * A missing URL must break the build, not produce a site that quietly calls
 * `undefined/products`. There is no default here on purpose: a fallback would make
 * exactly that failure mode invisible until a customer saw it.
 */

function requirePublic(name: 'NEXT_PUBLIC_API_URL' | 'NEXT_PUBLIC_SITE_URL', value?: string): string {
  if (!value || value.trim() === '') {
    throw new Error(
      `FATAL: ${name} is not set. Add it to .env.local (see .env.example) and to your ` +
        'hosting provider environment variables, then rebuild.',
    );
  }

  const trimmed = value.trim();

  try {
    new URL(trimmed);
  } catch {
    throw new Error(`FATAL: ${name} is not a valid absolute URL (got "${trimmed}").`);
  }

  // A trailing slash would produce `//api/public/...` once paths are appended.
  return trimmed.replace(/\/+$/, '');
}

/**
 * Auth API base URL.
 *
 * Must be a same-origin relative path (empty string) so that the Next.js proxy
 * at `/api/admin/auth/*` can intercept the request and forward it to the backend.
 * The session cookie then lands on the frontend origin (first-party) instead of
 * the cross-site backend origin, which is what Safari/iOS requires.
 *
 * In development this is `''` (same origin as the dev server). In production it
 * is also `''` — the proxy on Vercel forwards to the real backend.
 */
function requireAuthApiUrl(value?: string): string {
  // Empty string means "same origin" — the proxy intercepts it.
  if (!value || value.trim() === '') {
    return '';
  }

  const trimmed = value.trim();
  try {
    new URL(trimmed);
  } catch {
    throw new Error(`FATAL: NEXT_PUBLIC_AUTH_API_URL is not a valid absolute URL (got "${trimmed}").`);
  }
  return trimmed.replace(/\/+$/, '');
}

export const API_URL = requirePublic('NEXT_PUBLIC_API_URL', process.env.NEXT_PUBLIC_API_URL);
export const SITE_URL = requirePublic('NEXT_PUBLIC_SITE_URL', process.env.NEXT_PUBLIC_SITE_URL);
export const AUTH_API_URL = requireAuthApiUrl(process.env.NEXT_PUBLIC_AUTH_API_URL);

/** Hosts the image optimiser may fetch from. Cloudinary is always allowed. */
export const EXTRA_IMAGE_HOSTS = (process.env.NEXT_PUBLIC_IMAGE_HOSTS ?? '')
  .split(',')
  .map((host) => host.trim().toLowerCase())
  .filter(Boolean);

export const IMAGE_OPTIMISER_HOSTS = ['res.cloudinary.com', ...EXTRA_IMAGE_HOSTS];

export const IS_PRODUCTION = process.env.NODE_ENV === 'production';

/** Cookie names issued by the API. Kept here so nothing hardcodes a string. */
export const SESSION_COOKIE_NAME = 'admin_session';
export const CSRF_COOKIE_NAME = 'admin_csrf';
