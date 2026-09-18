import { notFound } from 'next/navigation';

/**
 * Catch-all for unknown public URLs.
 *
 * ## Why this exists
 *
 * Without it, a URL that matches no route is handled by the **root** `not-found.tsx`,
 * which renders outside the storefront shell — so a customer who mistypes a link lands
 * on a bare page with no header, no footer and no way back into the catalogue.
 *
 * This route lives inside `(public)`, so it inherits the storefront layout: the header,
 * the footer and the navigation are all there. It does nothing but hand off to
 * `notFound()`, which renders the `(public)/not-found.tsx` that this layout owns.
 *
 * It intentionally matches every unmatched public path *except* `/admin/*` — the admin
 * area has its own layout and its own 404 behaviour.
 */
export default function PublicCatchAll() {
  notFound();
}
