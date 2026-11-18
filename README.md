# Store Frontend — Storefront & Admin

A single Next.js application serving two completely separated surfaces for a single-owner
electrical & sanitary retail shop:

- **Public storefront** (`/`, `/products`, `/categories`, `/contact`) — an anonymous product
  catalogue where customers order on **WhatsApp**. No accounts, no cart, no online payment.
- **Admin back office** (`/admin`) — the owner's private area for products, stock, purchases,
  sales, expenses and profit.

Both talk to the NestJS API in `../backend`. See [`../backend/README.md`](../backend/README.md)
for the API itself.

---

## Table of contents

1. [Tech stack](#tech-stack)
2. [Requirements](#requirements)
3. [Installation](#installation)
4. [Environment variables](#environment-variables)
5. [Folder structure](#folder-structure)
6. [Architecture](#architecture)
7. [Public routes](#public-routes)
8. [Admin routes](#admin-routes)
9. [Authentication](#authentication)
10. [API integration](#api-integration)
11. [Running in development](#running-in-development)
12. [Production build and start](#production-build-and-start)
13. [Important commands](#important-commands)
14. [Troubleshooting](#troubleshooting)
15. [Deployment](#deployment)
16. [Development notes](#development-notes)

---

## Tech stack

| | Version | Why |
|---|---|---|
| Next.js | 16.3 (App Router) | Server Components for the storefront, client rendering for the admin |
| React | 19.3 | |
| TypeScript | 5.9 | Strict, plus `noUnusedLocals` / `noUnusedParameters` |
| Tailwind CSS | 4.3 | CSS-first config; design tokens live in `globals.css` |
| TanStack Query | 5.x | Server state for the admin (caching, retries, invalidation) |
| React Hook Form + Zod | 7.x / 4.x | The product form and client-side validation |
| Radix UI | dialog, dropdown-menu, select, label, slot | Accessible primitives behind the design system |
| `class-variance-authority` + `tailwind-merge` + `clsx` | | Variant styling and conflict-free class merging |
| `lucide-react` | 1.x | Icons |
| `sonner` | 2.x | Toasts |
| Inter + IBM Plex Sans Arabic (via `next/font`) | | Typography — Inter carries Latin script (codes, currency symbols), IBM Plex Sans Arabic carries the Arabic interface |

There is **no** Redux, Zustand, MobX or other global state manager. Server state is TanStack
Query; everything else is component state or URL state.

### The application is Arabic-only, and right-to-left

There is no i18n layer and no bilingual mode — deliberately. The document is
`lang="ar" dir="rtl"` (set once in `src/app/layout.tsx`), every user-visible string is written
in Arabic, and the layout is built on **CSS logical properties** (`ms-`/`me-`, `ps-`/`pe-`,
`start-`/`end-`, `text-start`/`text-end`) rather than mirrored overrides. Three consequences
worth knowing before touching the UI:

- **Directional icons are mirrored with `rtl:-scale-x-100`**, not swapped for a second icon.
  Chevrons, pagination arrows and breadcrumbs are the only icons that flip; a delete icon or a
  brand mark must not.
- **Digits stay Western (`1`, `2`, `3`)** everywhere, pinned in `lib/format.ts`. An Arabic-set
  browser would otherwise render Arabic-Indic digits, which breaks a column of prices and makes a
  product code like `SCH-16A-1P` inconsistent with itself. Dates are the one exception: they use
  `ar-LB` month names.
- **Letter-spacing is neutralised** for the tracking utilities in `globals.css`. Arabic is a
  joined script, so any tracking pulls apart letters that must stay connected.

---

## Requirements

- **Node.js 20+** (built and verified on 22.15)
- The **backend API running** — the storefront fetches on the server, so a production build
  needs the API reachable too (see [Deployment](#deployment))

---

## Installation

```bash
cd frontend
npm install
```

Not an npm workspace, on purpose — see the note in `../backend/README.md`.

---

## Environment variables

```bash
cp .env.example .env.local
```

| Variable | Required | Value |
|---|---|---|
| `API_URL` | **yes, server-only** | Base URL for server-side API reads, **without** `/api` or a trailing slash. Local: `http://localhost:3001`. Never add a `NEXT_PUBLIC_` prefix. |
| `NEXT_PUBLIC_SITE_URL` | **yes** | Public origin of this site. Used for canonical URLs, Open Graph and the sitemap. Local: `http://localhost:3000` |
| `BACKEND_URL` | **yes, server-only** | Upstream API origin for the browser `/api/admin/*` and `/api/public/*` proxy; keep it equal to `API_URL`. Local: `http://localhost:3001`. |
| `NEXT_PUBLIC_AUTH_API_URL` | no | Keep empty to send browser admin requests through the same-origin proxy and preserve first-party cookies. |
| `NEXT_PUBLIC_IMAGE_HOSTS` | no | Extra image hosts for `next/image`, comma-separated. Cloudinary is always allowed. |
| `REVALIDATE_SECRET` | **yes in production** | Server-only shared secret; must match the backend value. Never use a `NEXT_PUBLIC_` prefix. |

### Validation is strict, with no fallbacks

`src/lib/env.ts` validates the server API origin when running on the server. In the
browser, the API base is empty so requests target the storefront's own `/api` paths:

```ts
export const API_URL =
  typeof window === 'undefined' ? requireUrl('API_URL', process.env.API_URL) : '';
```

Two reasons this is written the way it is:

1. **No server fallback.** A missing `API_URL` stops server rendering or build page-data
   collection; a missing `BACKEND_URL` makes the proxy return 503.
2. **Same-origin browser requests.** Backend addresses do not use `NEXT_PUBLIC_` and are
   not embedded in client JavaScript. The server proxy preserves paths and query strings.
   Public proxy requests accept only GET/HEAD and do not forward session credentials.
   Admin requests retain their streamed bodies, Origin and first-party cookie behavior.

> **Reminder:** configure `API_URL`, `BACKEND_URL` and `NEXT_PUBLIC_SITE_URL` in
> `frontend/.env.local` and Vercel → Settings → Environment Variables. Remove the former
> `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_BACKEND_URL` variables, then redeploy.
> `.env.local` is gitignored. The upstream remains a publicly reachable API; this change
> keeps its address out of normal browser bundles and requests.

---

## Folder structure

```
frontend/
├── next.config.ts            image host allow-list, workspace root, webpack note
├── postcss.config.mjs        Tailwind v4 PostCSS plugin
├── tailwindcss tokens        src/app/globals.css (@theme block)
├── scripts/                  live verification scripts (see below)
└── src/
    ├── app/
    │   ├── layout.tsx            root: font, metadataBase, providers — nothing else
    │   ├── globals.css           design tokens + base styles
    │   ├── not-found.tsx         catch-all 404 (neutral)
    │   ├── robots.ts             crawler rules
    │   ├── sitemap.ts            generated from the live catalogue
    │   │
    │   ├── (public)/             THE STOREFRONT — route group, adds no URL segment
    │   │   ├── layout.tsx        header + footer + settings (server-rendered)
    │   │   ├── page.tsx          home
    │   │   ├── error.tsx         error boundary
    │   │   ├── not-found.tsx     storefront 404, inside the shell
    │   │   ├── [...slug]/        unknown public URLs → the storefront 404
    │   │   ├── products/         page.tsx, [slug]/page.tsx, loading.tsx
    │   │   ├── categories/       page.tsx, [slug]/page.tsx
    │   │   └── contact/page.tsx
    │   │
    │   └── admin/                THE BACK OFFICE
    │       ├── layout.tsx        noindex for the whole area
    │       ├── login/page.tsx    OUTSIDE the guard
    │       └── (dashboard)/      the authenticated area
    │           ├── layout.tsx        AdminShell + AdminSettingsProvider
    │           ├── page.tsx          dashboard
    │           ├── products/         page, new, [id]
    │           ├── categories/page.tsx
    │           ├── inventory/        page, adjustments
    │           ├── purchases/        page, new, [id], returns
    │           ├── sales/            page, new, [id], returns
    │           ├── expenses/page.tsx
    │           ├── suppliers/page.tsx
    │           ├── reports/page.tsx
    │           └── settings/page.tsx
    │
    ├── components/
    │   ├── ui/                   THE DESIGN SYSTEM (see below)
    │   ├── public/               storefront components
    │   ├── admin/                admin components
    │   ├── providers.tsx         QueryClientProvider + Toaster
    │   └── settings-provider.tsx store settings + currency, shared by both surfaces
    │
    ├── lib/
    │   ├── env.ts                validated environment (no fallbacks)
    │   ├── api/http.ts           the single HTTP layer
    │   ├── api/public.ts         storefront endpoints (cached, server-side)
    │   ├── api/admin.ts          admin endpoints (credentialed, client-side)
    │   ├── auth/use-session.ts   session hook for the admin
    │   ├── format.ts             money, dates, numbers — display only
    │   ├── dates.ts              period presets → exact instants
    │   ├── whatsapp.ts           wa.me link + prefilled message builders
    │   └── utils.ts              cn()
    │
    └── types/api.ts              the API wire contract
```

### The design system (`components/ui/`)

`button` · `input` (input, textarea, native select, checkbox) · `card` (card + badges) ·
`table` · `dialog` (modal **and** side sheet) · `dropdown-menu` · `select` (Radix) · `field`
(form scaffolding, error summary) · `feedback` (alert, skeleton, empty state) · `pagination`

Every screen composes these, so spacing, radii, focus rings, colour tone and touch-target
sizes are decided once. Adding a screen does not mean inventing a look.

---

## Architecture

### Two surfaces, structurally separated

The separation is not a convention — it is the route tree.

```
src/app/
├── (public)/      its own layout, header, footer, settings, 404 and error boundary
├── admin/
│   ├── login/     OUTSIDE the guard
│   └── (dashboard)/   the authenticated shell
```

`/admin/login` is a **sibling** of the guarded `(dashboard)` group rather than a child of it.
That is what makes the classic redirect loop impossible: there is no route arrangement in
which the guard protects the page that satisfies it.

The route group `(dashboard)` adds no URL segment — the dashboard is `/admin`, not
`/admin/(dashboard)`.

### Server Components vs Client Components

The storefront is **server-rendered**. Pages fetch on the server and ship HTML. The only
client boundaries are:

| Client component | Why |
|---|---|
| `site-header.tsx` | Needs the active path and a mobile menu |
| `catalogue-filters.tsx` | Submits on change; a real `<form method="get">` so it also works without JavaScript |
| `admin/**` | The whole admin area |

Everything else — the footer, product cards, product detail, the sitemap — renders on the
server. That is what keeps the catalogue fast on a phone on a weak connection, which is the
situation most of this shop's customers are in.

The admin is the opposite, deliberately: it is an authenticated tool, so it is client-rendered
with TanStack Query, and its shell waits for the session before rendering anything.

### Public/admin isolation, concretely

| | Public | Admin |
|---|---|---|
| Layout | `(public)/layout.tsx` | `admin/(dashboard)/layout.tsx` |
| Shell | Header + footer, product-first | Sidebar + topbar, data-first |
| Auth | none | `AdminShell` guard → redirect to `/admin/login` |
| Data | `lib/api/public.ts`, server-side, cached | `lib/api/admin.ts`, client-side, credentialed |
| Indexing | indexable, canonical URLs, JSON-LD | `noindex, nofollow` in metadata **and** `robots.txt` |
| API area | `/api/public/*` | `/api/admin/*` |

No admin component is imported into a public page, and no public component is responsible for
admin behaviour.

### Routing

| | |
|---|---|
| App Router | File-based, Server Components by default |
| Route groups | `(public)` and `(dashboard)` — grouping without a URL segment |
| URL state | Filters, sorting and pagination live in the query string, so every catalogue view is a shareable, indexable link |
| Dynamic params | `params` and `searchParams` are **awaited** (the Next 15+ API) |
| Metadata | `generateMetadata()` per area: the public layout sets a title template from the store name; the admin layout sets `noindex` |
| SEO | `robots.ts`, `sitemap.ts` generated from the live catalogue, Open Graph tags, `Product` JSON-LD |

### Authentication state

`lib/auth/use-session.ts` asks the API `GET /api/admin/auth/me` and treats the answer as the
single source of truth:

- **loading** → the shell renders a skeleton, so an unauthenticated visitor never sees a flash
  of a dashboard that cannot load
- **401** → `router.replace('/admin/login')`
- **200** → profile available; the shell renders

There is no client-side token, no `localStorage` flag and no JWT-decoding trick. All three
would be ways of guessing at something the server already knows.

**This hook is a UX affordance, not security.** The API rejects the same request with 401
whether or not any JavaScript ran. Deleting this hook would change what the owner sees; it
would not change what anyone can access.

### State management

| Kind of state | Where |
|---|---|
| Server data (admin) | TanStack Query — `staleTime: 30s`, one retry, **no** refetch on window focus, no retry on 4xx |
| Server data (public) | Next.js `fetch` cache with per-resource revalidation |
| Filters, sort, pagination | The URL |
| Session | TanStack Query (`/auth/me`), one key |
| Store settings + currency | React context, seeded on the server |
| Form state | React Hook Form |
| Transient UI | Component state |

The Query client is created **inside** `React.useState` in `providers.tsx`, never at module
scope — a module-level client would be shared across requests on the server and leak one
visitor's cache into another's.

### Public data fetching and caching

`src/lib/cache/public-cache.ts` owns the public fetch policy for Next.js 16.3.
The application uses tagged `fetch` caching; Cache Components are not enabled.

| Cached read | Before migration | Current interval | Tag | Routes consuming the read |
|---|---|---|---|---|
| `settingsApi.get()` | 300 seconds | 86400 seconds | `settings` | Public layout and metadata, `/`, `/products`, `/products/[slug]`, `/categories`, `/categories/[slug]`, `/contact` |
| `categoriesApi.list()` | 300 seconds | 86400 seconds | `categories` | `/`, `/products`, `/categories`, `/categories/[slug]`, `/sitemap.xml` |
| `categoriesApi.get()` | 300 seconds | 86400 seconds | `categories` | `/categories/[slug]` |
| `productsApi.list()` | 60 seconds | 86400 seconds | `products` | `/`, `/products` (including search, sort and pagination), `/categories/[slug]`, related products on `/products/[slug]` |
| `productsApi.get()` | 60 seconds | 86400 seconds | `products` | `/products/[slug]` and its metadata |
| `productsApi.sitemapEntries()` | 3600 seconds | 86400 seconds | `products` | `/sitemap.xml` |

`/sitemap.xml` renders its XML per request (`export const revalidate = 0`) so a
separate Vercel metadata response cache cannot retain stale catalogue URLs.
Its product and category fetches still use explicit 86400-second intervals and
the existing tags. Repeated requests reuse those cached reads; invalidating
`products` or `categories` refreshes the corresponding data on the next request.
The sitemap XML itself is not a static ISR response.

The 24-hour interval is a fallback. Next.js refreshes expired entries when another
request arrives; it does not schedule a refresh at midnight. Routes that consume
`searchParams` remain dynamic, and their public data reads retain the existing cache
relationships. Admin requests, authentication, writes and uploads do not use this policy.

On-demand invalidation remains active: a successful backend `POST`, `PUT`, `PATCH` or
`DELETE` passes through `PublicCacheInterceptor`, which sends the affected tags to
`POST /api/revalidate` with `X-Revalidate-Secret`. The endpoint accepts only `settings`,
`categories` and `products`, then calls `revalidateTag(tag, { expire: 0 })`. This expires
entries immediately so the next read fetches fresh data, including the public reads
used to render the sitemap. Settings-only invalidation does not expire its product
or category data. No path-based invalidation or per-product tags are used.

| Backend mutation path prefix | Expired tags | Effect |
|---|---|---|
| `/api/admin/settings` | `settings` | Storefront shell, contact information and public metadata |
| `/api/admin/products` | `products`, `categories` | Listings, details, images, category counts and sitemap data, including old slugs |
| `/api/admin/categories` | `categories`, `products` | Category lists/details, associated products and sitemap data |
| `/api/admin/inventory`, `/api/admin/sales`, `/api/admin/purchases` | `products` | Public availability and product data; includes nested adjustment/return routes |

Failed writes and reads do not invalidate caches. The notification is asynchronous;
if it fails, the backend logs the failure and cached content may remain stale until
the fallback refresh succeeds. Keep the shared secret and tag vocabulary aligned
between both applications. When changing this policy, verify rejected and authenticated
invalidation against existing data, then check the affected routes and sitemap. Do not
create or modify production business records just to test caching.

### Forms and validation

Two layers, and the backend is authoritative:

1. **Client** — React Hook Form + Zod in `components/admin/product-form.tsx`. The schema
   mirrors the server's rules so a malformed price is caught as it is typed rather than after
   a round trip.
2. **Server** — DTO validation is mandatory and cannot be bypassed.

Money is handled as a **string** from the first keystroke to the request body — never a float.
Counts (`minimumStock`, `openingStockQuantity`) are validated as digit strings and converted
once at submit; `z.coerce.number()` was avoided because in Zod 4 it gives the schema an
`unknown` input type and breaks the resolver's typing.

Server field errors are mapped onto the matching inputs:

```ts
for (const [path, messages] of Object.entries(error.fieldErrors)) {
  setError(path.split('.')[0] as keyof ProductFormValues, { message: messages[0] });
}
```

Anything left over is shown as a summary, so a refusal is never silent.

### Error, loading and empty states

Every list has **four** states, built from the same components
(`components/ui/feedback.tsx`, `components/admin/screen.tsx`):

| State | Presentation |
|---|---|
| Loading | Skeletons shaped like the content that is coming, so the page does not jump |
| Empty | A named state with a next action ("Add your first product"), never a blank panel |
| Error | `QueryError`, which passes the API's own message through — the API writes messages worth reading, e.g. *"Not enough stock for X. Available: 5, requested: 10."* |
| Full | The table or grid |

`(public)/error.tsx` shows the digest for support without leaking internals;
`(public)/not-found.tsx` and `[...slug]` keep a mistyped URL inside the storefront shell.

### Responsive / mobile

Designed, not shrunk:

- **Tables stay tables**, but secondary columns are hidden below `md`, so what remains on a
  phone is the three things needed to act: the item, its stock and its price.
- **The admin sidebar** is persistent on desktop, a drawer below `lg`.
- **Touch targets** are one notch taller on small screens (`h-11 sm:h-10`).
- **Inputs are 16px on mobile** (`text-base sm:text-sm`) because iOS Safari zooms the page
  when a focused input is smaller — disorienting enough that people abandon forms.
- **Dialogs are full-width minus a margin** on a phone, constrained above.
- **Wide content scrolls inside its own container** (`TableScroll`), never the page.
- `prefers-reduced-motion` is respected.

### Security-relevant frontend decisions

- **No token in JavaScript.** The session is an HttpOnly cookie the browser sends
  automatically. Nothing is written to `localStorage` or `sessionStorage`.
- **The CSRF cookie is deliberately readable** — the double-submit pattern requires the client
  to echo it in `X-CSRF-Token`. It grants no authority on its own.
- **Credentials on admin calls only.** `lib/api/http.ts` sends `credentials: 'include'` for
  authenticated requests; public reads use `same-origin` and are cached.
- **CSP and other security headers** are set by the API via helmet. The frontend does not
  serve authenticated data of its own.
- **Image hosts are allow-listed.** `next.config.ts` permits Cloudinary plus any host in
  `NEXT_PUBLIC_IMAGE_HOSTS`. An unlisted host still *displays*, via a plain `<img>` fallback in
  `components/public/product-image.tsx` — rather than allowing `**`, which would let the server
  fetch any URL.
- **The admin is `noindex`** in metadata and in `robots.txt`. A courtesy, not a control: the API
  answers 401 regardless.
- **No `dangerouslySetInnerHTML`** except the `Product` JSON-LD block, whose content is built
  from values already rendered on the page.

---

## Public routes

| Route | Contents |
|---|---|
| `/` | Hero with search, category tiles, recent products, "how to order" (3 steps), visit-us card |
| `/products` | Catalogue: search, category filter, sort, pagination, availability badges |
| `/products/[slug]` | Product detail: price, availability, images, specs, WhatsApp order button, related products, `Product` JSON-LD |
| `/categories` | All categories with active product counts |
| `/categories/[slug]` | One category's catalogue |
| `/contact` | Address, phone, hours, WhatsApp, and how ordering works |
| `/robots.txt` | Allows all, disallows `/admin`, points at the sitemap |
| `/sitemap.xml` | Generated from the live catalogue |

### The WhatsApp ordering flow

Every product card and the product detail page carry an **Order via WhatsApp** button (labelled
**اطلب عبر واتساب**). It opens `https://wa.me/<number>?text=<prefilled>` where the message names
the product, its code and its price:

```
مرحباً، أود الاستفسار عن:
قاطع شنايدر أحادي القطب 16 أمبير
رمز المنتج: SCH-16A-1P
السعر: $7.50
```

The number comes from store settings — never hardcoded — and is stored as **digits only, with
the country code**, because it is interpolated into a `wa.me/` link where any punctuation
produces a link that opens nothing.

If no number is configured, the button is replaced by a note asking customers to call instead.
The seed leaves it blank on purpose.

**A WhatsApp click never moves stock.** The public API has no write endpoints at all, so there
is no code path a customer could trigger that changes a quantity. Stock moves only when the
owner records a sale in the admin.

### Images and SEO

- `next/image` optimises Cloudinary (and allow-listed) hosts — resized, AVIF/WebP — with an
  `<img loading="lazy">` fallback so one unlisted URL cannot break a page.
- Per-page `generateMetadata`: titles, descriptions, canonical URLs, Open Graph.
- `Product` JSON-LD with price and availability, limited to fields a customer can already see.
- Filtered and paginated catalogue views are `noindex, follow` so they do not compete with the
  canonical catalogue in search results.
- `SITE_URL` makes every metadata URL absolute.

---

## Admin routes

| Route | Screen |
|---|---|
| `/admin/login` | Sign-in (outside the guard) |
| `/admin` | Dashboard: today's sales/purchases/expenses/net profit, stock position, 30-day trend chart, needs-attention list, best sellers, recent activity |
| `/admin/products` | List: search, category/stock/status filters, row actions |
| `/admin/products/new` | Create, optionally with opening stock |
| `/admin/products/[id]` | Edit + image management (upload, or attach by URL) |
| `/admin/categories` | List + create/edit dialog |
| `/admin/inventory` | Stock levels, lowest first, with cost value |
| `/admin/inventory/adjustments` | Record a counted quantity **and** the movement ledger |
| `/admin/purchases` | List with supplier and date filters |
| `/admin/purchases/new` | Record a purchase; shows the projected weighted average cost per line |
| `/admin/purchases/[id]` | Detail + return goods to the supplier |
| `/admin/purchases/returns` | Goods sent back |
| `/admin/sales` | List with date filters |
| `/admin/sales/new` | The till: search, add lines, live stock check, one save |
| `/admin/sales/[id]` | Detail with the frozen cost per line + record a customer return |
| `/admin/sales/returns` | Customer returns |
| `/admin/expenses` | List + create/edit dialog + category management |
| `/admin/suppliers` | List + create/edit dialog |
| `/admin/reports` | One screen, switchable: Profit · Sales · Purchases · Inventory · Expenses |
| `/admin/settings` | Store name, WhatsApp number, contact details, currency, reorder default |

### Three admin screens worth understanding

**The till (`/admin/sales/new`)** is designed around the shortest path from "which product" to
"saved": search with stock shown inline, quantities and prices editable in place, stock
validated as you type, one button. The displayed total is labelled *"Estimated total
(confirmed on save)"* — the request sends quantities and prices, and the API computes and
returns the authoritative figures.

**Purchases (`/admin/purchases/new`)** show the **projected weighted average cost** per line
before saving, because that unit cost becomes the basis for the COGS of every future sale of
that product.

**Adjustments (`/admin/inventory/adjustments`)** take **what the owner counted**, not a
difference, and require a reason. The movement ledger sits on the same screen, so the
correction and the evidence are one scroll apart.

### Reports

A single screen with a segmented control, because the owner thinks *"how did last month go?"*,
not *"I will open the purchase report"*. The period is chosen once and applies to whichever
report is showing. Presets resolve to **exact instants in the browser** — "this month" is a
statement about the owner's timezone, and the API refuses to guess it.

### Charts

`components/admin/charts.tsx` — hand-drawn SVG, about 150 lines, no charting dependency. The
dashboard and reports need a small grouped bar chart and a single-series bar chart; a library
would add ~100 kB of client JavaScript and a React-19 compatibility surface for features this
screen does not use. Accessibility is handled with `role="img"` plus an off-screen list of the
same values, so a chart is never the only way to read the data.

---

## Authentication

- **Sign-in:** `/admin/login` — username and password, `noValidate` with `required` plus
  authoritative server validation.
- **Session:** an HttpOnly cookie (`admin_session`) issued by the API. The frontend never sees
  or stores the token.
- **CSRF:** the API also sets a readable `admin_csrf` cookie; `lib/api/http.ts` echoes it in
  `X-CSRF-Token` on every mutating request. Components never think about this.
- **Guard:** `AdminShell` redirects to `/admin/login` on 401, using `router.replace` so Back
  does not bounce the user in again.
- **Logout:** the account menu or the sidebar calls `POST /admin/auth/logout`, clears the
  query cache and redirects. A failed logout still signs out locally and says so.
- **Expiry:** the session lasts `JWT_EXPIRES_IN` (7 days by default). `useSession` re-checks on
  window focus, so an expired session redirects rather than failing every subsequent save.

---

## API integration

**One HTTP layer** — `src/lib/api/http.ts`. Every request goes through it, which is what makes
three rules enforceable in one place:

1. **The envelope is unwrapped once.** The API always answers `{ success, message, data }` or
   `{ success: false, message, errors }`, so no component writes `response.body.data`.
2. **Credentials and CSRF are automatic.** Admin calls send the session cookie and the
   `X-CSRF-Token` header.
3. **Failures are typed.** Callers get an `ApiError` carrying the status and the field-level
   messages — exactly what a form needs:

```ts
error.isUnauthorized   // → redirect to login
error.isValidationFailure
error.fieldErrors      // → { sellingPrice: ["..."] }
error.isConflict       // → a business rule refused it
```

A **network** failure is deliberately *not* converted into an `ApiError`: a browser that cannot
reach the API is a different situation from an API that answered "no", and the UI says
different things about each.

**Endpoint modules** — `lib/api/public.ts` (server-side, cached) and `lib/api/admin.ts`
(client-side, credentialed) — group calls by resource, mirroring the API surface.

**The wire contract** — `src/types/api.ts`. It is written out on this side rather than imported
from the backend, because the two apps deploy separately and a client bundle must not pull
NestJS decorations or Prisma types. Every monetary field is typed as a **string**, matching
what the API sends, so a component cannot accidentally do `price * quantity` with a float.

**Image uploads** are the one call that bypasses `request()`: a multipart body must not have a
`Content-Type` header set by us (the browser adds the boundary), while the CSRF header still
has to be attached.

---

## Running in development

```bash
# 1. configure
cp .env.example .env.local    # set API_URL, BACKEND_URL and NEXT_PUBLIC_SITE_URL

# 2. make sure the API is running (in another terminal)
cd ../backend && npm run start:dev

# 3. run
npm run dev                   # → http://localhost:3000
```

- Storefront: `http://localhost:3000`
- Admin: `http://localhost:3000/admin` (sign-in at `/admin/login`)

The storefront reads store settings from the API, so the catalogue is empty until the backend
is seeded and running.

---

## Production build and start

```bash
npm ci
npm run build                 # next build --webpack
npm run start                 # next start
```

> **Why `--webpack`?** Next 16 defaults to Turbopack, which needs a native SWC binary. On the
> machine this was built on, `@next/swc-win32-x64-msvc` failed to load
> (`is not a valid Win32 application` — the package was corrupted by an interrupted install),
> so both scripts pass `--webpack`, which is officially supported and produces the same output.
> Where the native binary loads correctly you can drop the flag for faster builds; nothing else
> changes. To repair a corrupt binary: `npm install --force` inside `frontend/`.

**The build fetches store settings from the API**, so the API must be reachable at build time.
That is intentional: a storefront that cannot read its own catalogue should fail to deploy
rather than go live empty.

---

## Important commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server (webpack) |
| `npm run build` | Production build (webpack) |
| `npm run start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` — the frontend's static gate |

There is **no `npm run lint`**: Next 16 removed the built-in `next lint` command, and a flat
ESLint config would need a second `typescript-eslint` install. `typecheck` plus the build is
the static check.

> From the **repository root**, a `package.json` provides aggregate scripts so you do not have
> to `cd` between projects: `npm run install:all`, `npm run dev:frontend`, `npm run dev:backend`,
> `npm run build`, `npm run typecheck`, `npm test`, `npm run db:migrate`, `npm run db:seed`.
> Note that the root `npm run lint` covers the **backend only**, because this app has no ESLint
> script.

### Live verification scripts (`scripts/`)

These run against **running servers** and are the frontend's equivalent of an integration
suite:

| Script | What it checks |
|---|---|
| `node scripts/verify-site.mjs` | Every route renders (status + key content), the `(public)` catch-all returns a storefront 404, the public catalogue carries no internal field names, and `/admin` renders no data while signed out |
| `node scripts/verify-whatsapp.mjs` | Sets a WhatsApp number through the API, asserts the public endpoint publishes it, asserts punctuation is refused, then clears it |
| `node scripts/verify-whatsapp-button.mjs` | Configures a number, waits out the settings cache, and asserts the product page renders a button linking to `wa.me/<number>` with a prefilled message containing the product, its code and its price — then clears the number again |

The WhatsApp scripts need `ADMIN_PASSWORD` in the environment:

```bash
ADMIN_PASSWORD=<admin password> node scripts/verify-whatsapp-button.mjs
```

Both always clear the number in a `finally` block, so a test number can never be left
configured to misdirect a real enquiry.

---

## Troubleshooting

| Symptom | Cause |
|---|---|
| `FATAL: API_URL is not set` | Missing server variable. Add it to `.env.local` and your host's environment, then rebuild. |
| `FATAL: ... is not a valid absolute URL` | The value must include the scheme, e.g. `http://localhost:3001`. |
| Every page 500s on first load | The API is not running, or server `API_URL` is wrong. |
| The build fails fetching page data | The API is unreachable at build time — see [Production build and start](#production-build-and-start). |
| Admin redirects to login repeatedly | Check server `BACKEND_URL`, keep `NEXT_PUBLIC_AUTH_API_URL` empty for the same-origin proxy, and verify cookies are forwarded. |
| Admin actions fail with 403 | The CSRF cookie is missing. Reload the page; `/auth/me` re-issues it. |
| A price you just changed still shows the old value | Check the backend revalidation logs, `REVALIDATE_URL`, and matching `REVALIDATE_SECRET`; the 24-hour window is only the fallback when on-demand invalidation fails. |
| A product image does not appear | The host is not allow-listed for optimisation — it should still render via the fallback. Add the host to `NEXT_PUBLIC_IMAGE_HOSTS`. |
| Upload says image storage is not configured | Cloudinary keys are missing on the **backend**. Attach images by URL instead. |
| `@next/swc-... is not a valid Win32 application` | Corrupt native package: `npm install --force` inside `frontend/`. |
| A stale build is serving on an unexpected port | A previous `next start` is still running. `next start` picks the next free port if 3000 is taken. |

---

## Deployment

1. Set server-only `API_URL` and public `NEXT_PUBLIC_SITE_URL` in the host's environment (Vercel →
   Settings → Environment Variables, or `.env.production` on a VPS). Set
   server-only `BACKEND_URL` to the same API origin and keep `NEXT_PUBLIC_AUTH_API_URL`
   empty for the admin proxy. Configure `REVALIDATE_SECRET` to match the backend.
2. `npm ci && npm run build`
3. `npm run start`

Notes:

- Browser admin requests use the **same-origin `/api/admin/*` proxy**, which forwards
  session cookies to the backend and returns fresh cookies on the storefront origin.
  Preserve this proxy when hosting the API on a different domain.
- Browser public reads use `/api/public/*` on the storefront origin. Server Components
  fetch from `API_URL` directly, retaining the 86400-second tagged cache policy.
- **`NEXT_PUBLIC_*` values are baked in at build time.** Changing one requires a rebuild — a
  redeploy of the same artifact will not pick it up.
- **`NEXT_PUBLIC_SITE_URL` must be the real public origin**, because it drives canonical URLs,
  Open Graph tags and the sitemap.
- The build needs the API reachable; if you deploy the frontend before the backend, the build
  will fail loudly rather than publish an empty catalogue.
- Remember to set the store's **WhatsApp number** in Admin → Settings after the first deploy.
  Until then the storefront tells customers to call.

---

## Development notes

### Conventions this codebase follows

- **Money is a string.** `formatMoney` parses it for display only. No component computes a
  total, a margin or a COGS figure. Anything authoritative comes from the API.
- **Comments explain *why*.** Where a decision is non-obvious — why a cookie is readable, why a
  redirect lives where it does, why a validation rule exists — the reason is written down. The
  *what* is left to the code.
- **Components stay small.** A page composes components; it does not implement a table, a form
  and a chart inline. Shared behaviour lives in `components/ui` or `components/admin`.
- **Server by default.** Add `'use client'` only where interactivity requires it, and as far
  down the tree as possible.
- **The design system is the only styling layer.** Tailwind utility classes are used directly,
  but variant colours, radii and focus treatments come from `components/ui`.

### Adding a feature

1. Add the wire types to `src/types/api.ts`.
2. Add the call to `lib/api/admin.ts` (or `public.ts`).
3. Build the screen from `components/ui` and the `screen.tsx` helpers (`PageHeader`,
   `QueryState`, `LoadingRows`, `TableEmptyState`).
4. Cover all four states: loading, empty, error, full.

### What is deliberately absent

No global state manager, no charting library, no form library on the simple screens, no
component-test framework, no dark mode, no i18n. Each was considered and skipped for a stated
reason — see [Architecture](#architecture) and the limitations in the review accompanying this
documentation.
