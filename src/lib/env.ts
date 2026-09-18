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

export const API_URL = requirePublic('NEXT_PUBLIC_API_URL', process.env.NEXT_PUBLIC_API_URL);
export const SITE_URL = requirePublic('NEXT_PUBLIC_SITE_URL', process.env.NEXT_PUBLIC_SITE_URL);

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
