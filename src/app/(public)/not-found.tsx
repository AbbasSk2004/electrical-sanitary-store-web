import Link from 'next/link';

import { Button } from '@/components/ui/button';

/**
 * Shown when a URL does not match anything — a mistyped link, or a product that the
 * owner has deactivated.
 *
 * The message deliberately does not say which of the two it is: telling a visitor
 * "this product existed but was deactivated" is internal information. It offers the
 * two useful ways forward instead.
 */
export default function PublicNotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-5 px-4 py-24 text-center sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">غير موجود</p>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
        لم نتمكن من العثور على هذه الصفحة
      </h1>
      <p className="text-sm leading-relaxed text-slate-600">
        قد يكون الرابط قديماً، أو لم يعد المنتج متوفراً. الكتالوج الكامل ما زال متاحاً.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild>
          <Link href="/products">تصفّح كل المنتجات</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/categories">تسوّق حسب التصنيف</Link>
        </Button>
      </div>
    </div>
  );
}
