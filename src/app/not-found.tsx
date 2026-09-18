import type { Metadata } from 'next';

import { Button } from '@/components/ui/button';

/**
 * The application's fallback for a URL that matches nothing at all.
 *
 * Kept neutral rather than storefront-branded: it also catches a mistyped `/admin/…`
 * path, and it must render without any settings (it is reached precisely when a page
 * failed to load).
 */
export const metadata: Metadata = {
  title: 'الصفحة غير موجودة',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="max-w-md space-y-4 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">404</p>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          هذه الصفحة غير موجودة
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          قد يكون الرابط قديماً أو مكتوباً بشكل خاطئ.
        </p>
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          <Button asChild>
            <a href="/">الانتقال إلى المتجر</a>
          </Button>
          <Button asChild variant="secondary">
            <a href="/admin">دخول الإدارة</a>
          </Button>
        </div>
      </div>
    </div>
  );
}
