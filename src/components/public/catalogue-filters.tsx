'use client';

import { Search, X } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/input';
import type { PublicCategory } from '@/types/api';

/**
 * Catalogue search and filters.
 *
 * ## Progressive enhancement, not a JavaScript-only widget
 *
 * It is a real `<form method="get">` pointing at the same URL the page is served
 * from, with named inputs. That means the filters work with JavaScript disabled, the
 * URL stays shareable and bookmarkable, and the browser's back button behaves the way
 * people expect.
 *
 * The one enhancement is that changing a dropdown submits the form immediately
 * (`requestSubmit`), so filtering a catalogue does not require pressing a button on a
 * phone. `requestSubmit` rather than `submit()` so that a submit handler — and the
 * browser's own validation — would still run.
 *
 * The `page` parameter is deliberately absent from the form: changing a filter must
 * return to the first page, and any page number would otherwise be carried along.
 */

const SORT_OPTIONS = [
  { value: 'newest', label: 'الأحدث أولاً' },
  { value: 'name', label: 'الاسم أبجدياً' },
  { value: 'price_asc', label: 'السعر: من الأقل إلى الأعلى' },
  { value: 'price_desc', label: 'السعر: من الأعلى إلى الأقل' },
];

export interface CatalogueFiltersProps {
  action: string;
  categories: PublicCategory[];
  current: {
    search?: string;
    categorySlug?: string;
    sort?: string;
  };
  /** True on a category page, where the category is already in the path. */
  hideCategoryFilter?: boolean;
  /** Rendered under the fields, e.g. an item count. */
  summary?: React.ReactNode;
}

export function CatalogueFilters({
  action,
  categories,
  current,
  hideCategoryFilter = false,
  summary,
}: CatalogueFiltersProps) {
  const formRef = React.useRef<HTMLFormElement>(null);
  const [searchValue, setSearchValue] = React.useState(current.search ?? '');

  const submitNow = () => formRef.current?.requestSubmit();

  const hasFilters = Boolean(current.search || current.categorySlug || current.sort);

  return (
    <form
      ref={formRef}
      action={action}
      method="get"
      role="search"
      className="space-y-3"
      aria-label="تصفية المنتجات"
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            name="search"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder="ابحث بالاسم أو رمز المنتج…"
            aria-label="ابحث عن منتجات"
            className="h-11 w-full rounded-lg border border-slate-300 bg-white ps-9 pe-3 text-base text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 hover:border-slate-400 focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20 sm:h-10 sm:text-sm"
          />
        </div>

        {!hideCategoryFilter ? (
          <NativeSelect
            name="categorySlug"
            defaultValue={current.categorySlug ?? ''}
            onChange={submitNow}
            aria-label="تصفية حسب التصنيف"
            className="sm:w-52"
          >
            <option value="">كل التصنيفات</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </NativeSelect>
        ) : null}

        <NativeSelect
          name="sort"
          defaultValue={current.sort ?? 'newest'}
          onChange={submitNow}
          aria-label="ترتيب المنتجات"
          className="sm:w-48"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>

        {/* The only control that needs a visible button: a text field cannot be
            submitted on change, because typing is not a decision. */}
        <Button type="submit" className="sm:w-auto">
          بحث
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm text-slate-500">{summary}</div>

        {hasFilters ? (
          <Button asChild variant="ghost" size="sm" icon={<X className="h-3.5 w-3.5" />}>
            {/* Clearing means going back to the bare URL, which is also the only
                way to drop the category filter on a category page. */}
            <a href={action}>مسح عوامل التصفية</a>
          </Button>
        ) : null}
      </div>
    </form>
  );
}
