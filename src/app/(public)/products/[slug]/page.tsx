import { Check, MapPin, MessageCircle, Phone, ShieldCheck, Truck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ProductCard } from '@/components/public/product-card';
import { ProductImage } from '@/components/public/product-image';
import { Badge } from '@/components/ui/card';
import { productsApi, settingsApi } from '@/lib/api/public';
import { ApiError } from '@/lib/api/api';
import { SITE_URL } from '@/lib/env';
import { formatMoney } from '@/lib/format';
import { productEnquiryMessage, whatsappLink } from '@/lib/whatsapp';

/**
 * Product detail.
 *
 * The page a customer lands on from a WhatsApp link, so it has to answer four
 * questions immediately: what is it, what does it cost, is it in stock, and how do I
 * get it. Everything else is secondary.
 *
 * ## Structured data
 *
 * A `Product` JSON-LD block is emitted so the page can appear with a price and
 * availability in search results. Only publishable fields are included — no cost, no
 * quantity — so the markup cannot become an information leak.
 */

export interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Load the product, or answer a real 404.
 *
 * A missing product and a deactivated one are the same thing to a customer, and the
 * API reports both as 404. Translating that into `notFound()` is only half the job:
 * the status code on the wire has to be a 404 too, not a 200 that merely *renders*
 * the not-found UI. That is why this route has no `loading.tsx` above it — a Suspense
 * boundary would let Next commit the response before this ever ran. See
 * `../products/(list)/loading.tsx` for the full explanation.
 */
async function loadProduct(slug: string) {
  try {
    return await productsApi.get(slug);
  } catch (error) {
    // A deactivated product answers 404 from the API; the page should too, rather
    // than rendering a product the shop no longer sells.
    if (error instanceof ApiError && error.isNotFound) {
      notFound();
    }
    throw error;
  }
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await loadProduct(slug);
  const settings = await settingsApi.get();

  const description =
    product.description?.slice(0, 300).trim() ||
    `${product.name} — ${formatMoney(product.sellingPrice, settings.currencySymbol)} في ${settings.storeName}.`;

  return {
    title: product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: 'website',
      title: product.name,
      description,
      url: `${SITE_URL}/products/${product.slug}`,
      images: product.primaryImageUrl ? [{ url: product.primaryImageUrl }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  const settings = await settingsApi.get();

  const isAvailable = product.availability === 'available';
  const whatsappConfigured = settings.whatsappNumber.trim().length > 0;

  const orderMessage = productEnquiryMessage({
    name: product.name,
    sku: product.sku,
    sellingPrice: product.sellingPrice,
    currencySymbol: settings.currencySymbol,
    productUrl: `${SITE_URL}/products/${product.slug}`,
  });

  const galleryImages =
    product.images.length > 0
      ? product.images
      : product.primaryImageUrl
        ? [{ imageUrl: product.primaryImageUrl, isPrimary: true }]
        : [];

  // Sibling products, so a dead end is never a dead end.
  const related = product.category
    ? await productsApi.list({ categorySlug: product.category.slug, pageSize: 5 })
    : undefined;

  const relatedProducts =
    related?.items.filter((item) => item.id !== product.id).slice(0, 4) ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <nav aria-label="مسار التنقل" className="mb-5 text-sm text-slate-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="transition-colors hover:text-slate-800">
              الرئيسية
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/products" className="transition-colors hover:text-slate-800">
              المنتجات
            </Link>
          </li>
          {product.category ? (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href={`/categories/${product.category.slug}`}
                  className="transition-colors hover:text-slate-800"
                >
                  {product.category.name}
                </Link>
              </li>
            </>
          ) : null}
        </ol>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* ── Images ─────────────────────────────────────────────────────────── */}
        <div className="space-y-3">
          <div className="relative aspect-square overflow-hidden rounded-[var(--radius-card)] border border-slate-200 bg-white">
            <ProductImage
              src={galleryImages[0]?.imageUrl ?? null}
              alt={product.name}
              priority
              fit="contain"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>

          {galleryImages.length > 1 ? (
            <ul className="grid grid-cols-4 gap-3">
              {galleryImages.slice(1, 5).map((image) => (
                <li
                  key={image.imageUrl}
                  className="relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-white"
                >
                  <ProductImage
                    src={image.imageUrl}
                    alt=""
                    fit="contain"
                    sizes="(max-width: 1024px) 25vw, 12vw"
                  />
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {/* ── Details and order ──────────────────────────────────────────────── */}
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {product.brand ? <Badge tone="neutral">{product.brand}</Badge> : null}

              {isAvailable ? (
                <Badge tone="success">
                  <Check className="h-3 w-3" aria-hidden="true" />
                  متوفر
                </Badge>
              ) : (
                <Badge tone="muted">نفد من المخزون</Badge>
              )}
            </div>

            <h1 className="text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-3xl">
              {product.name}
            </h1>

            {product.sku ? (
              <p className="text-sm text-slate-500">
                رمز المنتج: <span className="font-medium text-slate-700">{product.sku}</span>
              </p>
            ) : null}
          </div>

          <div className="rounded-[var(--radius-card)] border border-slate-200 bg-white p-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-3xl font-semibold tabular tracking-tight text-slate-900">
                {formatMoney(product.sellingPrice, settings.currencySymbol)}
              </p>
              <p className="text-sm text-slate-500">لكل {product.unit}</p>
            </div>

            <p className="mt-2 text-xs text-slate-500">
              السعر بـ{settings.currencyCode || 'USD'}. يُؤكَّد عبر واتساب قبل الدفع.
            </p>

            <div className="mt-5 space-y-2">
              {whatsappConfigured ? (
                <a
                  href={whatsappLink(settings.whatsappNumber, orderMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-whatsapp text-base font-medium text-white transition-colors hover:bg-whatsapp-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-whatsapp focus-visible:ring-offset-2"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  اطلب عبر واتساب
                </a>
              ) : (
                // Better to say the shop has not finished setting up than to show a
                // button that goes nowhere.
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
                  الطلب عبر واتساب غير متاح حالياً. يرجى الاتصال بالمتجر للطلب.
                </p>
              )}

              {settings.phone ? (
                <a
                  href={`tel:${settings.phone.replace(/\s/g, '')}`}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  اتصل {settings.phone}
                </a>
              ) : null}
            </div>

            <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
              <li className="flex gap-2">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <span>الاستلام من المتجر، أو توصيل محلي للطلبات الأكبر.</span>
              </li>
              <li className="flex gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <span>الدفع نقداً عند الاستلام أو التوصيل. لا دفع بالبطاقة عبر الموقع.</span>
              </li>
              {settings.address ? (
                <li className="flex gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <span>{settings.address}</span>
                </li>
              ) : null}
            </ul>
          </div>

          {product.description ? (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-slate-900">تفاصيل المنتج</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {product.description}
              </p>
            </section>
          ) : null}
        </div>
      </div>

      {/* ── Related ───────────────────────────────────────────────────────────── */}
      {relatedProducts.length > 0 && product.category ? (
        <section className="mt-14">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              المزيد في {product.category.name}
            </h2>
            <Link
              href={`/categories/${product.category.slug}`}
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              عرض الكل
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                currencySymbol={settings.currencySymbol}
                whatsappNumber={settings.whatsappNumber}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/*
        Structured data. Only fields a customer can already see are published, so the
        markup cannot become a side channel for internal data.
      */}
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger -- JSON-LD must be inline; the
        // content is built from our own values and serialised by `JSON.stringify`.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.name,
            sku: product.sku ?? undefined,
            brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
            description: product.description ?? undefined,
            image: galleryImages.map((image) => image.imageUrl),
            offers: {
              '@type': 'Offer',
              priceCurrency: settings.currencyCode || 'USD',
              price: product.sellingPrice,
              availability: isAvailable
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
              url: `${SITE_URL}/products/${product.slug}`,
            },
          }),
        }}
      />
    </div>
  );
}
