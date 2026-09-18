/**
 * Catalogue paging and ordering, shared by the storefront's two list routes.
 *
 * `/products` and `/categories/[slug]` present the same catalogue over the same query
 * parameters, so the rules that turn a URL into a page — how many items a page holds,
 * which sort values are legal, which URL is canonical for a given view — are written
 * once here. Two copies of this logic is how `/products?page=2` and
 * `/categories/x?page=2` end up disagreeing about what page 2 means.
 */

/** Twelve products a page. Sent to the API explicitly, never applied client-side. */
export const CATALOGUE_PAGE_SIZE = 12;

export const CATALOGUE_SORTS = ['newest', 'name', 'price_asc', 'price_desc'] as const;
export type CatalogueSort = (typeof CATALOGUE_SORTS)[number];

/** Anything unrecognised is "no preference" rather than an error — the API applies its default. */
export function parseCatalogueSort(value: string | undefined): CatalogueSort | undefined {
  return CATALOGUE_SORTS.includes(value as CatalogueSort) ? (value as CatalogueSort) : undefined;
}

/** A page number below 1, fractional, or not a number at all is page 1. */
export function parseCataloguePage(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

export interface CatalogueView {
  sort?: CatalogueSort;
  page: number;
}

/**
 * The canonical URL of a catalogue view.
 *
 * `canonical` says "this is the URL that owns this content", and a wrong one is worse
 * than none: pointing page 4 at page 1 tells a crawler that everything on page 4 is a
 * duplicate of page 1, which is how the tail of a catalogue stops being discovered. So:
 *
 *   • **A page keeps its own URL.** `?page=3` is canonical to `?page=3`.
 *   • **A sort keeps its ordering.** `?sort=price_asc` is not the same content as the
 *     default ordering, so it is preserved rather than flattened away — canonicalising
 *     a differently-ordered page onto the default ordering would point at different
 *     items.
 *   • **The default sort is the bare URL.** `?sort=newest` and no parameter render the
 *     same list, so they must not be two canonical URLs.
 *
 * Free-text search and the `/products?categorySlug=` duplicate are handled by the
 * caller, which knows what each of those views is a duplicate *of*.
 */
export function catalogueCanonical(basePath: string, view: CatalogueView): string {
  const query = new URLSearchParams();

  if (view.sort && view.sort !== 'newest') {
    query.set('sort', view.sort);
  }
  if (view.page > 1) {
    query.set('page', String(view.page));
  }

  const search = query.toString();
  return search ? `${basePath}?${search}` : basePath;
}
