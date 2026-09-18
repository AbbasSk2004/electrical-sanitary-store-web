import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { CatalogueBrowser } from '@/components/public/catalogue-browser';
import { categoriesApi, productsApi, settingsApi } from '@/lib/api/public';
import { ApiError } from '@/lib/api/api';
import {
  CATALOGUE_PAGE_SIZE,
  catalogueCanonical,
  parseCataloguePage,
  parseCatalogueSort,
} from '@/lib/catalogue';

/**
 * A single category's catalogue.
 *
 * The category lives in the path rather than a query parameter so the URL reads as a
 * section of the shop (`/categories/circuit-breakers`) and is indexable in its own
 * right. Filtering inside the category still works, and the category filter is hidden
 * because moving to another category is a navigation, not a filter.
 *
 * ## Pagination stays crawlable
 *
 * Sorting and paging both arrive through the URL and the pager renders real links, so
 * page 3 of a category is a plain HTML page a crawler can reach and read. Its canonical
 * URL is itself — pointing every page at the section's first page is what makes the
 * rest of a section disappear from an index. `catalogueCanonical` owns that rule and
 * applies it identically here and on `/products`.
 */

export interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ search?: string; sort?: string; page?: string }>;
}

async function loadCategory(slug: string) {
  try {
    return await categoriesApi.get(slug);
  } catch (error) {
    // A category the owner has deactivated is "not found" as far as the storefront is
    // concerned — the API answers 404 for it, and so should this page.
    if (error instanceof ApiError && error.isNotFound) {
      notFound();
    }
    throw error;
  }
}

export async function generateMetadata({
  params,
  searchParams,
}: CategoryPageProps): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const category = await loadCategory(slug);
  const settings = await settingsApi.get();

  const sort = parseCatalogueSort(query.sort);
  const page = parseCataloguePage(query.page);

  return {
    title: category.name,
    description:
      category.description ||
      `${category.name} في ${settings.storeName} — ${category.productCount} منتج متوفر. اطلب عبر واتساب.`,
    alternates: {
      canonical: catalogueCanonical(`/categories/${encodeURIComponent(category.slug)}`, {
        sort,
        page,
      }),
    },
  };
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const category = await loadCategory(slug);

  const sort = parseCatalogueSort(query.sort);
  const page = parseCataloguePage(query.page);

  const [settings, categories, products] = await Promise.all([
    settingsApi.get(),
    categoriesApi.list(),
    productsApi.list({
      search: query.search?.trim() || undefined,
      categorySlug: category.slug,
      sort,
      page,
      pageSize: CATALOGUE_PAGE_SIZE,
    }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="mb-6 space-y-2">
        <nav aria-label="مسار التنقل" className="text-sm text-slate-500">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <a href="/" className="transition-colors hover:text-slate-800">
                الرئيسية
              </a>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <a href="/categories" className="transition-colors hover:text-slate-800">
                التصنيفات
              </a>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-medium text-slate-700">{category.name}</li>
          </ol>
        </nav>

        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          {category.name}
        </h1>

        {category.description ? (
          <p className="max-w-3xl text-sm leading-relaxed text-slate-600">
            {category.description}
          </p>
        ) : null}
      </header>

      <CatalogueBrowser
        action={`/categories/${category.slug}`}
        products={products}
        categories={categories}
        currencySymbol={settings.currencySymbol}
        whatsappNumber={settings.whatsappNumber}
        current={{
          search: query.search?.trim() || undefined,
          sort,
        }}
        hideCategoryFilter
        emptyTitle={`لا نتائج مطابقة في ${category.name}`}
        emptyDescription="جرّب كلمة أخرى، أو تصفّح الكتالوج كاملاً."
      />
    </div>
  );
}
