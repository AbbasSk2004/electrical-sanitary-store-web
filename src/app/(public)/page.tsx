import { ArrowRight, MessageCircle, PackageSearch, Search, Truck } from 'lucide-react';
import Link from 'next/link';

import { ProductCard } from '@/components/public/product-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { categoriesApi, productsApi, settingsApi } from '@/lib/api/public';
import { whatsappLink, generalEnquiryMessage } from '@/lib/whatsapp';

/**
 * Home.
 *
 * A **server component**: the whole page is rendered on the server and cached, so it
 * is fast on a phone on a weak connection — which is the situation most of this
 * shop's customers are in.
 *
 * The hierarchy is deliberate and follows what a customer does:
 *
 *   1. Where am I and what can I do? → hero with the two real actions (browse,
 *      WhatsApp) and a search box.
 *   2. What kind of thing do I need? → category tiles.
 *   3. Show me something → the newest products.
 *   4. How does buying work here? → an explicit three-step strip, because "order on
 *      WhatsApp, pay cash" is unusual enough to need saying.
 *
 * ## The product strip is a shelf, not a second catalogue
 *
 * Twelve products, asked for from the API as twelve — the limit is part of the
 * query, not a `slice()` over everything. That keeps the page's cost independent of
 * how large the shop grows, and it means the strip's product links are in the
 * server-rendered HTML, so a crawler discovers those detail pages from the homepage.
 * Anything beyond the first twelve belongs to `/products`, which is where the
 * crawlable, paginated catalogue lives.
 */
const FEATURED_PRODUCT_LIMIT = 12;

export default async function HomePage() {
  const settings = await settingsApi.get();
  const [categories, newest] = await Promise.all([
    categoriesApi.list(),
    productsApi.list({ sort: 'newest', pageSize: FEATURED_PRODUCT_LIMIT }),
  ]);

  const whatsappConfigured = settings.whatsappNumber.trim().length > 0;

  return (
    <>
      {/* ── Hero ────────────────────────────────────────────────────────────── */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">
              {settings.tagline || 'مستلزمات كهربائية وصحية'}
            </p>

            <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              {settings.storeName}
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              {settings.description ||
                'تصفّح ما هو متوفر لدينا واطلب عبر واتساب. نؤكد لك التوفّر والسعر خلال دقيقة، ثم تستلم من المتجر أو نوصله إليك.'}
            </p>

            {/* A GET form, so search works with JavaScript disabled and produces a
                shareable URL rather than client-side state. */}
            <form action="/products" method="get" className="mt-7 flex gap-2" role="search">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  name="search"
                  placeholder="ابحث عن قواطع، كابلات، خلاطات…"
                  aria-label="ابحث عن منتجات"
                  className="h-12 w-full rounded-lg border border-slate-300 bg-white ps-9 pe-3 text-base text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 hover:border-slate-400 focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20"
                />
              </div>
              <Button type="submit" size="lg" className="shrink-0">
                بحث
              </Button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button asChild variant="secondary">
                <Link href="/products">
                  تصفّح كل المنتجات
                  <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
                </Link>
              </Button>

              {whatsappConfigured ? (
                <Button asChild variant="whatsapp" icon={<MessageCircle className="h-4 w-4" />}>
                  <a
                    href={whatsappLink(
                      settings.whatsappNumber,
                      generalEnquiryMessage(settings.storeName),
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    اسأل على واتساب
                  </a>
                </Button>
              ) : null}
            </div>

            {settings.openingHours ? (
              <p className="mt-5 text-sm text-slate-500">{settings.openingHours}</p>
            ) : null}
          </div>
        </div>
      </section>

      {/* ── Categories ──────────────────────────────────────────────────────── */}
      {categories.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                تسوّق حسب التصنيف
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                كل ما لدينا على الرف، مرتّب بالطريقة التي تُخطَّط بها الورشة.
              </p>
            </div>
            <Link
              href="/categories"
              className="hidden shrink-0 text-sm font-medium text-brand-700 hover:underline sm:block"
            >
              كل التصنيفات
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="group flex flex-col gap-2 rounded-[var(--radius-card)] border border-slate-200 bg-white p-4 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-raised)]"
              >
                <span className="text-sm font-medium text-slate-900 group-hover:text-brand-700">
                  {category.name}
                </span>
                <span className="text-xs text-slate-500">
                  {category.productCount} {category.productCount === 1 ? 'منتج' : 'منتجات'}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* ── Newest products ─────────────────────────────────────────────────── */}
      {newest.items.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                أضيف حديثاً
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                أحدث ما وصل إلى المتجر.
              </p>
            </div>
            <Link
              href="/products"
              className="hidden shrink-0 text-sm font-medium text-brand-700 hover:underline sm:block"
            >
              عرض الكل
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {newest.items.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                currencySymbol={settings.currencySymbol}
                whatsappNumber={settings.whatsappNumber}
                // The first row is above the fold on most screens, so those images
                // load eagerly and the rest lazily.
                priority={index < 4}
              />
            ))}
          </div>

          <div className="mt-6 sm:hidden">
            <Button asChild variant="secondary" className="w-full">
              <Link href="/products">عرض كل المنتجات</Link>
            </Button>
          </div>
        </section>
      ) : null}

      {/* ── How to order ────────────────────────────────────────────────────── */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">كيف تطلب</h2>
          <p className="mt-1 text-sm text-slate-600">
            لا حساب ولا دفع إلكتروني. ثلاث خطوات، تماماً كما لو زرت المتجر.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="space-y-2 pt-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-sm font-semibold text-white">
                  1
                </div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <PackageSearch className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  اعرف ما تحتاجه
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  تصفّح الكتالوج أو ابحث عن القطعة. كل منتج يعرض سعره وما إذا كان متوفراً على
                  الرف.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-2 pt-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-sm font-semibold text-white">
                  2
                </div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <MessageCircle className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  أرسل لنا رسالة على واتساب
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  اضغط زر واتساب على المنتج وتُكتب الرسالة نيابةً عنك. نؤكد لك السعر والكمية.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-2 pt-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-sm font-semibold text-white">
                  3
                </div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Truck className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  استلم أو رتّب التوصيل
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  ادفع نقداً في المتجر أو عند التوصيل للطلبات المحلية. نخبرك عندما يصبح الطلب
                  جاهزاً.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ── Visit ───────────────────────────────────────────────────────────── */}
      {settings.address || settings.phone ? (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <Card>
            <CardContent className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900">زوروا المتجر</h2>
                {settings.address ? (
                  <p className="text-sm text-slate-600">{settings.address}</p>
                ) : null}
                {settings.openingHours ? (
                  <p className="text-sm text-slate-600">{settings.openingHours}</p>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2">
                {settings.phone ? (
                  <Button asChild variant="secondary">
                    <a href={`tel:${settings.phone.replace(/\s/g, '')}`}>
                      اتصل {settings.phone}
                    </a>
                  </Button>
                ) : null}
                <Button asChild variant="secondary">
                  <Link href="/contact">تواصل وعنوان</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
      ) : null}
    </>
  );
}
