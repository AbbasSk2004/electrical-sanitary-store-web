import { NextRequest, NextResponse } from 'next/server';

/**
 * Auth proxy — makes cross-origin session cookies first-party for Safari/WebKit.
 *
 * ## Why this exists
 *
 * The backend (`store-backend-*.run.app`) sets `SameSite=None; Secure` cookies on
 * login. Chromium accepts these when the browser directly targets the backend, but
 * Safari/iOS's Intelligent Tracking Prevention treats the session cookie as a
 * third-party cookie (different registrable domain from `skaiki-store.vercel.app`)
 * and drops it, so the subsequent `GET /api/admin/auth/me` arrives without a session
 * and answers 401. The owner sees the login success toast, is redirected to `/admin`,
 * the shell immediately calls `/me`, gets 401, and the guard sends them back to
 * `/admin/login` — cycling forever.
 *
 * This proxy turns every `POST /api/admin/auth/login` into a server-to-server call
 * so the Set-Cookie lands on `skaiki-store.vercel.app` (same origin, no ITP
 * restriction). After login the session cookie is first-party and survives across
 * all browsers. The `me` / `profile` / `logout` reads and writes also pass through
 * the proxy so the browser's `admin_session` cookie is forwarded to Cloud Run on
 * every authenticated request, and the browser stores any fresh cookies on the
 * frontend origin.
 *
 * The proxy only touches auth endpoints. All other `/api/*` traffic (public
 * products, categories, settings) goes straight through to the backend without
 * touching the proxy, preserving original behavior.
 */

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL;

/** Only the auth sub-routes need the proxy — everything else passes through. */
function matches(path: string): boolean {
  return (
    path.startsWith('/api/admin/auth/login') ||
    path.startsWith('/api/admin/auth/me') ||
    path.startsWith('/api/admin/auth/logout') ||
    path.startsWith('/api/admin/auth/profile')
  );
}

export async function proxy(request: NextRequest) {
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (!matches(pathname) || !BACKEND) {
    // Not an auth route, or backend URL not configured — let Next.js serve it normally.
    return undefined;
  }

  // Forward the original pathname and query string unchanged.
  // The browser request is `https://skaiki-store.vercel.app/api/admin/auth/login`
  // and the backend expects exactly `/api/admin/auth/login` — no stripping, no
  // duplication. We swap only the origin (scheme + host) while preserving
  // pathname and search intact.
  const upstreamUrl = new URL(pathname + url.search, BACKEND);

  // Build upstream headers from the browser request.
  //   - Origin is forwarded as-is from the browser so the backend's CsrfGuard sees
  //     `https://skaiki-store.vercel.app` (which is in CORS_ORIGINS) and accepts it.
  //     We deliberately do NOT overwrite it with `BACKEND`: doing so would make the
  //     backend see its own origin as the request origin, which is not on the allow
  //     list, and mutating requests such as PATCH /profile would receive a 403.
  //   - Cookie header carries the browser's admin_session + admin_csrf tokens.
  const upstreamHeaders = new Headers(request.headers);
  upstreamHeaders.delete('Host');

  // Read the request body once so we can forward it to the upstream.
  // We read as text (not stream) because the Edge runtime's `fetch` accepts a
  // string body reliably, and auth payloads are small (username + password or a
  // profile update). A stream would risk double-consumption if the response body
  // were also read later; text avoids that entirely.
  let body: string | undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    body = await request.text();
  }

  // Include Content-Length so the upstream knows the body size.
  // Use TextEncoder in the Edge runtime (Buffer is not available there).
  if (body !== undefined) {
    const byteLength = new TextEncoder().encode(body).length;
    upstreamHeaders.set('Content-Length', String(byteLength));
    upstreamHeaders.set('Content-Type', 'application/json');
  }

  const fetchOptions: RequestInit = {
    method: request.method,
    headers: upstreamHeaders,
    body,
    // Server-to-server — no credentials mode restriction applies.
    credentials: 'omit',
  };

  return fetch(upstreamUrl, fetchOptions).then(async (upstreamResp) => {
    const status = upstreamResp.status;
    const respHeaders = new Headers(upstreamResp.headers);

    // Forward Content-Type so the browser knows how to parse the response body.
    respHeaders.set('Content-Type', upstreamResp.headers.get('Content-Type') ?? 'application/json');

    // Forward Set-Cookie so the browser stores the new session / CSRF cookies on
    // the frontend origin (first-party). We must do this manually because
    // NextResponse.from() does not propagate Set-Cookie into the client-visible
    // response object.
    //
    // The upstream Set-Cookie has no Domain attribute (COOKIE_DOMAIN is unset in
    // production), so the browser associates the cookie with the response origin:
    // skaiki-store.vercel.app. It is now a first-party cookie; Safari's ITP no
    // longer applies, and the session survives across all browsers.
    const setCookieValues = upstreamResp.headers.getSetCookie();
    if (setCookieValues) {
      for (const c of setCookieValues) {
        respHeaders.append('Set-Cookie', c);
      }
    }

    return new NextResponse(upstreamResp.body, {
      status,
      headers: respHeaders,
    });
  });
}

/**
 * Match only the auth routes so the proxy does not run on every request.
 */
export const config = {
  matcher: [
    '/api/admin/auth/login',
    '/api/admin/auth/me',
    '/api/admin/auth/logout',
    '/api/admin/auth/profile',
  ],
};
