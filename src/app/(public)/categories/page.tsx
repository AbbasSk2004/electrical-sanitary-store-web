import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { ProductImage } from '@/components/public/product-image';
import { EmptyState } from '@/components/ui/feedback';
import { categoriesApi, settingsApi } from '@/lib/api/public';

/**
 * The category index.
 *
 * A plain, scannable list of sections with their product counts, so a customer who
 * does not know the exact name of a part can still find the right shelf. Images are
 * used when the owner has set one, and are decorative — the name carries the meaning.
 */
export async function generateMetadata(): Promise<Metadata> {
  const settings = await settingsApi.get();

  return {
    title: 'التصنيفات',
    description: `كل تصنيفات المنتجات المتوفرة في ${settings.storeName}.`,
    alternates: { canonical: '/categories' },
  };
}

export default async function CategoriesPage() {
  const categories = await categoriesApi.list();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="mb-6 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          التصنيفات
        </h1>
        <p className="text-sm text-slate-600">
          كل ما نوفّره، مرتّب بالطريقة التي تُخطَّط بها الورشة.
        </p>
      </header>

      {categories.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-slate-200 bg-white">
          <EmptyState
            title="لا تصنيفات بعد"
            description="يجري إعداد الكتالوج حالياً. يرجى المحاولة بعد قليل."
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/categories/${category.slug}`}
              className="group flex items-center gap-4 rounded-[var(--radius-card)] border border-slate-200 bg-white p-4 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-raised)]"
            >
              {category.imageUrl ? (
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200">
                  <ProductImage
                    src={category.imageUrl}
                    alt=""
                    sizes="64px"
                    fit="contain"
                  />
                </div>
              ) : null}

              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold text-slate-900 group-hover:text-brand-700">
                  {category.name}
                </h2>
                {category.description ? (
                  <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                    {category.description}
                  </p>
                ) : null}
                <p className="mt-1 text-xs font-medium text-slate-400">
                  {category.productCount} {category.productCount === 1 ? 'منتج' : 'منتجات'}
                </p>
              </div>

              <ArrowRight
                className="h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-brand-600 rtl:-scale-x-100"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
