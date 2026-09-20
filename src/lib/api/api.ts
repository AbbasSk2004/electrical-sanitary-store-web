import { API_URL, AUTH_API_URL, CSRF_COOKIE_NAME } from '../env';
import type { ApiFailure, ApiSuccess, Paginated, PaginationMeta } from '@/types/api';

export type { ApiFailure, ApiSuccess, Paginated, PaginationMeta };

/**
 * The single HTTP layer — the foundation every request in this application is
 * built on, admin and public alike.
 *
 * Nothing above this file calls `fetch` directly. That is what makes four
 * cross-cutting rules enforceable in one place:
 *
 *   1. **The envelope is unwrapped once.** The API always answers
 *      `{ success, message, data }` (or `{ success: false, message, errors }`), so
 *      no component ever writes `response.body.data`.
 *   2. **Credentials and CSRF are automatic.** Every call sends and accepts
 *      cookies, because the API is a different origin; admin writes additionally
 *      echo the readable CSRF cookie in `X-CSRF-Token`. Components never think
 *      about either.
 *   3. **Failures are typed.** A caller gets an `ApiError` carrying the HTTP status
 *      and the field-level messages, which is exactly what a form needs to
 *      highlight the input that was wrong.
 *   4. **Query strings are built the same way.** `buildQuery` is the only place
 *      that turns a params object into a query string, so `undefined`, `null` and
 *      `''` are dropped consistently and no module invents its own convention.
 *
 * The per-domain modules live beside it — `admin/` and `public/` — and each owns
 * one resource's requests. They contain paths and payload shapes; they contain no
 * transport code, because all of that is here.
 */

/** Any non-2xx response, with everything a form needs to react to it. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** The session is missing or expired. The caller should send the user to login. */
  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  /** The request was understood but refused by a business rule. */
  get isConflict(): boolean {
    return this.status === 409;
  }

  get isValidationFailure(): boolean {
    return this.status === 400 && Boolean(this.fieldErrors);
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  /** The API is up but a dependency (image storage, say) is not. */
  get isServiceUnavailable(): boolean {
    return this.status === 502 || this.status === 503;
  }
}

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  /** Admin call: echo the CSRF cookie in the `X-CSRF-Token` header on writes.
   *  It does *not* control cookies — those travel on every call (see `request`). */
  authenticated?: boolean;
  /** Next.js caching. Omit for the default no-store behaviour on client calls. */
  next?: RequestInit['next'];
  signal?: AbortSignal;
  /** Server Components only: pass the caller's cookie header through. */
  cookieHeader?: string;
}

/**
 * Read a cookie the server deliberately made readable.
 *
 * Only used for the CSRF token, which is not a credential on its own: it exists to
 * be echoed back in a header, and the session token it protects stays HttpOnly and
 * unreachable from here.
 */
function readCsrfToken(): string | undefined {
  if (typeof document === 'undefined') {
    return undefined;
  }

  const match = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${CSRF_COOKIE_NAME}=`));

  return match?.slice(CSRF_COOKIE_NAME.length + 1);
}

/**
 * A value a query parameter may hold.
 *
 * Declared once so the per-domain modules cast to the same shape instead of each
 * writing out their own list of primitive types.
 */
export type QueryValue = string | number | boolean | null | undefined;

/** Query parameters, as accepted by {@link buildQuery}. */
export type QueryParams = Record<string, QueryValue>;

/**
 * Build a query string from a params object.
 *
 * `undefined`, `null` and `''` are omitted rather than serialised: `?search=`
 * means "search for nothing", which is a different request from "no search".
 */
export function buildQuery(params: QueryParams): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }
    search.set(key, String(value));
  }

  const query = search.toString();
  return query ? `?${query}` : '';
}

/**
 * Encode one URL path segment — **exactly once**.
 *
 * Next.js hands a dynamic route segment to `params` in the form it appeared in the
 * request line. For any non-ASCII slug — which is every Arabic product and category
 * in this shop — that form is percent-encoded, so `params.slug` arrives as
 * `%D9%82%D9%88…`. Encoding that again produced `%25D9%2582…`, a slug that exists
 * nowhere, and the API correctly answered 404: every Arabic product and category
 * page was broken, while the ASCII slugs the old seed used happened to survive
 * because they encode to themselves.
 *
 * Decoding before encoding makes the segment right whichever form the caller
 * received, so the fix holds for a future route as well as for these two — no page
 * has to know whether its segment arrived encoded. A value that is not valid
 * percent-encoding is taken as already decoded.
 */
export function pathSegment(value: string): string {
  try {
    return encodeURIComponent(decodeURIComponent(value));
  } catch {
    return encodeURIComponent(value);
  }
}

/**
 * Where a request must be sent.
 *
 * One rule, defined once and used by every transport, so `request` and
 * `requestMultipart` cannot drift apart:
 *
 *   • Server (a `cookieHeader` is present) — Cloud Run directly, with the
 *     incoming cookie forwarded explicitly. The server must never call the
 *     same-origin proxy: that would send Vercel back into itself.
 *   • Browser admin (`/api/admin/*`) — the same-origin proxy, so `Set-Cookie`
 *     lands on the frontend origin (first-party) and Safari keeps the session.
 *   • Everything else (public) — Cloud Run directly, bypassing the proxy.
 */
function resolveBaseUrl(path: string, cookieHeader?: string): string {
  if (cookieHeader) {
    return API_URL;
  }
  return path.startsWith('/api/admin') ? AUTH_API_URL : API_URL;
}

/**
 * Perform a request and return the unwrapped payload.
 *
 * Throws `ApiError` for any non-2xx response. A network failure is deliberately
 * *not* converted into an `ApiError`: a browser that cannot reach the API is a
 * different situation from an API that answered "no", and the UI says different
 * things about each.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, authenticated = false, next, signal, cookieHeader } = options;
  const baseUrl = resolveBaseUrl(path, cookieHeader);

  const headers: Record<string, string> = { Accept: 'application/json' };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (authenticated) {
    // The browser attaches the HttpOnly session cookie itself.
    const csrfToken = readCsrfToken();
    if (csrfToken && method !== 'GET') {
      headers['X-CSRF-Token'] = csrfToken;
    }
  }

  // Server Components cannot rely on the browser to forward cookies, so a caller
  // that needs an authenticated server-side read passes the header explicitly.
  if (cookieHeader) {
    headers['Cookie'] = cookieHeader;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    // `include`, on every call, not just the ones flagged `authenticated`.
    //
    // The API is always a different origin from this app — a separate port in
    // development, an `api.` subdomain in production — so every request here is
    // cross-origin. A cross-origin response's `Set-Cookie` is only honoured when
    // the credentials mode is `include`; under the `same-origin` default the
    // browser silently discards it. That is a trap on precisely the one call that
    // *sets* the session: login was accepted, the response carried the cookie,
    // and the browser threw it away, so the next `/auth/me` had no session to
    // present and answered 401. `include` is safe because the API pairs an exact
    // origin allow-list with `Access-Control-Allow-Credentials` — never a
    // wildcard, which credentials mode would reject anyway.
    credentials: 'include',
    ...(next ? { next } : {}),
    ...(signal ? { signal } : {}),
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let payload: ApiSuccess<T> | ApiFailure | undefined;

  try {
    payload = (await response.json()) as ApiSuccess<T> | ApiFailure;
  } catch {
    // A non-JSON body means something upstream failed (a proxy error page, a
    // crashed process). Report the status rather than a parse error. This message
    // is rendered to the owner, so it is Arabic like the rest of the interface.
    if (!response.ok) {
      throw new ApiError(`أعاد الخادم رداً غير متوقع (${response.status}).`, response.status);
    }
    return undefined as T;
  }

  // A success-shaped body can still arrive with a non-2xx status from a proxy, so
  // both conditions are checked rather than trusting the envelope alone.
  if (!response.ok || !payload || payload.success === false) {
    const failure = payload as ApiFailure | undefined;

    throw new ApiError(
      failure?.message ?? `فشل الطلب، الرمز ${response.status}.`,
      failure?.statusCode ?? response.status,
      failure?.errors,
    );
  }

  return payload.data;
}

/**
 * Is this the rejection `fetch` produces when its `AbortSignal` fires?
 *
 * Browsers reject with a `DOMException` named `AbortError`; a runtime that does not
 * expose `DOMException` (or wraps the failure) still carries the name, so the name
 * is checked rather than the constructor.
 */
function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

/**
 * Upload a file as `multipart/form-data`.
 *
 * A second *transport*, not a second client: the envelope, the credentials mode,
 * the CSRF header, the error mapping and the post-write cache rule are the same as
 * `request`'s, and deliberately implemented once, here. The only difference is
 * that the body is a `FormData` and the `Content-Type` header must be left alone —
 * the browser has to append the multipart boundary itself.
 */
export async function requestMultipart<T>(
  path: string,
  form: FormData,
  options: { authenticated?: boolean; cookieHeader?: string; signal?: AbortSignal } = {},
): Promise<T> {
  const { authenticated = true, cookieHeader, signal } = options;
  const baseUrl = resolveBaseUrl(path, cookieHeader);

  const headers: Record<string, string> = { Accept: 'application/json' };

  if (cookieHeader) {
    headers['Cookie'] = cookieHeader;
  }

  const csrfToken = authenticated ? readCsrfToken() : undefined;
  if (csrfToken) {
    headers['X-CSRF-Token'] = csrfToken;
  }

  let response: Response;

  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers,
      body: form,
      credentials: 'include',
      ...(signal ? { signal } : {}),
    });
  } catch (error) {
    // An aborted upload is a timeout, not a network fault: the caller cancelled
    // because the operation outran its budget. Reporting it as `ApiError` lets the
    // form show the same kind of message as any other refusal, and — importantly —
    // nothing has been persisted, so retrying is safe.
    if (isAbortError(error)) {
      throw new ApiError('انتهت مهلة رفع الصورة. لم يُحفظ شيء — حاول مرة أخرى.', 408);
    }
    throw error;
  }

  let payload: ApiSuccess<T> | ApiFailure | undefined;

  try {
    payload = (await response.json()) as ApiSuccess<T> | ApiFailure;
  } catch {
    throw new ApiError(`أعاد الخادم رداً غير متوقع (${response.status}).`, response.status);
  }

  if (!response.ok || !payload || payload.success === false) {
    const failure = payload as ApiFailure | undefined;

    throw new ApiError(
      failure?.message ?? `فشل الطلب، الرمز ${response.status}.`,
      failure?.statusCode ?? response.status,
      failure?.errors,
    );
  }

  // The tag dependency table lives in `lib/cache/public-cache.ts`; the actual
  // invalidation is triggered server-side by the NestJS interceptor after each
  // successful write, so no frontend call needs to fire anything off.
  return payload.data;
}

export { API_URL };
