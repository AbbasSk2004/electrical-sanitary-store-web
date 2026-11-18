/**
 * Frontend environment contract.
 *
 * API_URL is server-only. Browser requests use the storefront's own /api paths,
 * whose proxy knows the upstream BACKEND_URL. The backend origin therefore does
 * not need to be embedded in client JavaScript. Public site/image configuration
 * still uses literal NEXT_PUBLIC_ reads so Next.js can compile those values.
 * Missing required server URLs fail rather than silently targeting another host.
 */

function requireUrl(name: 'API_URL' | 'NEXT_PUBLIC_SITE_URL', value?: string): string {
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
    throw new Error(`FATAL: ${name} is not a valid absolute URL.`);
  }

  // A trailing slash would produce `//api/public/...` once paths are appended.
  return trimmed.replace(/\/+$/, '');
}

/**
 * Auth API base URL.
 *
 * Must be a same-origin relative path (empty string) so that the Next.js proxy
 * at `/api/admin/*` can intercept the request and forward it to the backend.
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

export const API_URL =
  typeof window === 'undefined' ? requireUrl('API_URL', process.env.API_URL) : '';
export const SITE_URL = requireUrl('NEXT_PUBLIC_SITE_URL', process.env.NEXT_PUBLIC_SITE_URL);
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
