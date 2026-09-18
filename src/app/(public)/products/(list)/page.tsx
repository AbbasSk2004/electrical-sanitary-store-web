import type { Metadata } from 'next';

import { CatalogueBrowser } from '@/components/public/catalogue-browser';
import { categoriesApi, productsApi, settingsApi } from '@/lib/api/public';
import {
  CATALOGUE_PAGE_SIZE,
  catalogueCanonical,
  parseCataloguePage,
  parseCatalogueSort,
  type CatalogueSort,
} from '@/lib/catalogue';

/**
 * The product catalogue.
 *
 * Everything the page needs comes from the URL — search text, category, sort, page —
 * so a filtered view is a link the owner can paste into a WhatsApp reply and the
 * result they see is the one the customer sees. That is also what makes each page
 * indexable: the pager renders real `<a>` links (see `CatalogueBrowser`), so page 2 is
 * reachable by a crawler without JavaScript and its product links are in the HTML.
 *
 * ## Paging is the server's job
 *
 * The page asks the API for exactly one window of products and renders the `meta` it
 * gets back. Nothing here fetches the catalogue and slices it — a shop that grows to
 * two thousand products must not make page one slower.
 *
 * In Next 15+ `searchParams` is a promise; awaiting it is the current API, not a
 * workaround.
 */

export interface ProductsPageProps {
  searchParams: Promise<{
    search?: string;
    categorySlug?: string;
    sort?: string;
    page?: string;
  }>;
}

/**
 * The canonical URL of the view currently being rendered.
 *
 * One view needs a canonical that is not simply "this URL, minus the search text": a
 * category filter is a duplicate of the section page. `/products?categorySlug=x` lists
 * the same products as `/categories/x` — the URL that is in the sitemap and that
 * carries the section's own pagination — so that is where its canonical points.
 *
 * Every other view — including pages 2 and beyond — is its own canonical. See
 * `catalogueCanonical`, which owns that rule for both list routes.
 */
function canonicalFor(params: {
  categorySlug?: string;
  sort?: CatalogueSort;
  page: number;
}): string {
  if (params.categorySlug) {
    return `/categories/${encodeURIComponent(params.categorySlug)}`;
  }

  return catalogueCanonical('/products', params);
}

export async function generateMetadata({ searchParams }: ProductsPageProps): Promise<Metadata> {
  const params = await searchParams;
  const settings = await settingsApi.get();

  const sort = parseCatalogueSort(params.sort);
  const page = parseCataloguePage(params.page);
  const isSearch = Boolean(params.search?.trim());

  return {
    title: isSearch ? `نتائج البحث: ${params.search}` : 'كل المنتجات',
    description: `تصفّح كتالوج المنتجات الكامل في ${settings.storeName}. اطلب عبر واتساب.`,
    // A free-text search is deliberately *not* offered as content: it is an unbounded
    // set of thin, near-duplicate pages. It stays `follow` so the products it lists are
    // still crawled, and it is `noindex` rather than canonicalised so it cannot compete
    // with the catalogue.
    alternates: isSearch ? {} : { canonical: canonicalFor({ ...params, sort, page }) },
    robots: isSearch ? { index: false, follow: true } : { index: true, follow: true },
  };
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;

  const sort = parseCatalogueSort(params.sort);
  const page = parseCataloguePage(params.page);

  const [settings, categories, products] = await Promise.all([
    settingsApi.get(),
    categoriesApi.list(),
    productsApi.list({
      search: params.search?.trim() || undefined,
      categorySlug: params.categorySlug || undefined,
      sort,
      page,
      pageSize: CATALOGUE_PAGE_SIZE,
    }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="mb-6 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          {params.search ? `نتائج البحث عن «${params.search}»` : 'كل المنتجات'}
        </h1>
        <p className="text-sm text-slate-600">
          {settings.tagline || 'مستلزمات كهربائية وصحية، متوفرة وجاهزة للاستلام.'}
        </p>
      </header>

      <CatalogueBrowser
        action="/products"
        products={products}
        categories={categories}
        currencySymbol={settings.currencySymbol}
        whatsappNumber={settings.whatsappNumber}
        current={{
          search: params.search?.trim() || undefined,
          categorySlug: params.categorySlug || undefined,
          sort,
        }}
      />
    </div>
  );
}
