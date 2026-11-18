import { NextRequest, NextResponse } from 'next/server';

/**
 * API proxy — keeps backend URLs on the server and session cookies first-party.
 *
 * ## Why this exists
 *
 * The backend sets `SameSite=None; Secure` cookies on
 * login. Chromium accepts these when the browser directly targets the backend, but
 * Safari/iOS's Intelligent Tracking Prevention treats the session cookie as a
 * third-party cookie (different registrable domain from `skaiki-store.vercel.app`)
 * and drops it, so the subsequent `GET /api/admin/auth/me` arrives without a session
 * and answers 401. The owner sees the login success toast, is redirected to `/admin`,
 * the shell immediately calls `/me`, gets 401, and the guard sends them back to
 * `/admin/login` — cycling forever.
 *
 * This proxy turns every `/api/admin/*` browser request into a server-to-server call
 * so Set-Cookie lands on the storefront origin. Reads, writes and uploads retain
 * their original cookies, Origin and streamed bodies. Public browser GET/HEAD
 * requests use `/api/public/*` without forwarding session credentials. Server
 * Components still fetch public data directly with their existing cache tags.
 */

const BACKEND = process.env.BACKEND_URL;

/** Only the backend's admin and public API namespaces are proxied. */
function matches(path: string): boolean {
  return (
    path === '/api/admin' ||
    path.startsWith('/api/admin/') ||
    path === '/api/public' ||
    path.startsWith('/api/public/')
  );
}

export async function proxy(request: NextRequest) {
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (!matches(pathname)) {
    return undefined;
  }

  if (!BACKEND) {
    return NextResponse.json({ message: 'API proxy is not configured.' }, { status: 503 });
  }

  const isPublic = pathname === '/api/public' || pathname.startsWith('/api/public/');
  if (isPublic && request.method !== 'GET' && request.method !== 'HEAD') {
    return NextResponse.json(
      { message: 'Method not allowed.' },
      { status: 405, headers: { Allow: 'GET, HEAD' } },
    );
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
  if (isPublic) {
    upstreamHeaders.delete('Cookie');
    upstreamHeaders.delete('Authorization');
    upstreamHeaders.delete('X-CSRF-Token');
  }
  // Let the upstream runtime determine framing for streamed bodies. Keeping a
  // stale Content-Length from the edge request while forwarding a stream can
  // mismatch multipart payloads, so drop it and let fetch set framing.
  upstreamHeaders.delete('Content-Length');

  // Forward the request body as an opaque stream so both JSON and
  // multipart/form-data (including binary files and boundaries) survive intact.
  // Never call request.text() here: decoding multipart to text corrupts binary
  // and the Content-Type boundary must be preserved byte-for-byte.
  // The browser-generated Content-Type (with boundary) is preserved as-is via
  // upstreamHeaders; do NOT overwrite it with application/json.
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const body = hasBody ? request.body : undefined;

  const fetchOptions: RequestInit = {
    method: request.method,
    headers: upstreamHeaders,
    body,
    // Server-to-server — no credentials mode restriction applies.
    credentials: 'omit',
    // Admin data stays private; public browser reads are not a second ISR cache.
    cache: 'no-store',
    // Required by Node/undici fetch when body is a ReadableStream.
    ...(body ? { duplex: 'half' as const } : {}),
  };

  return fetch(upstreamUrl, fetchOptions).then(async (upstreamResp) => {
    const status = upstreamResp.status;
    const respHeaders = new Headers(upstreamResp.headers);
    // Node fetch decodes compressed bodies but retains the wire headers. The
    // forwarded body needs fresh framing so browsers do not decode it twice.
    respHeaders.delete('Content-Encoding');
    respHeaders.delete('Content-Length');
    // Remove any combined Set-Cookie that Headers construction may have merged,
    // then re-append each cookie individually so admin_session and admin_csrf
    // stay separate headers.
    respHeaders.delete('Set-Cookie');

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
    if (!isPublic && setCookieValues) {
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
 * Match protected admin API routes and anonymous public reads.
 *
 * Every browser request to `/api/admin/*` goes through this proxy so that the
 * backend's Set-Cookie headers land on `skaiki-store.vercel.app` (first-party)
 * instead of the cross-site backend. `/api/public/*` browser reads share the
 * same origin while server-side public fetches retain their cache policy.
 * `/api/revalidate` is excluded and continues to run in Next.js itself.
 */
export const config = {
  matcher: ['/api/admin/:path*', '/api/public/:path*'],
};
