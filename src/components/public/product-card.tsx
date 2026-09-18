import Link from 'next/link';
import { MessageCircle } from 'lucide-react';

import { ProductImage } from '@/components/public/product-image';
import { Badge } from '@/components/ui/card';
import { formatMoney } from '@/lib/format';
import { whatsappLink, productEnquiryMessage } from '@/lib/whatsapp';
import type { PublicProductListItem } from '@/types/api';

/**
 * A product in the catalogue grid.
 *
 * Three decisions worth naming:
 *
 *   • **The whole card is the link**, not just the title. On a phone a customer taps
 *     a photograph, not a word, and a card-sized target is the difference between
 *     browsing and fighting the interface.
 *   • **Availability is a badge, never a number.** "Available" is what a customer
 *     needs; "42 in stock" is the owner's business.
 *   • **The WhatsApp button stops the event** and opens a chat directly. Someone who
 *     already knows what they want should not have to open the detail page first.
 */
export function ProductCard({
  product,
  currencySymbol,
  whatsappNumber,
  priority = false,
}: {
  product: PublicProductListItem;
  currencySymbol: string;
  whatsappNumber: string;
  priority?: boolean;
}) {
  const isAvailable = product.availability === 'available';
  const href = `/products/${product.slug}`;

  const orderLink = whatsappNumber
    ? whatsappLink(
        whatsappNumber,
        productEnquiryMessage({
          name: product.name,
          sku: product.sku,
          sellingPrice: product.sellingPrice,
          currencySymbol,
        }),
      )
    : null;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-slate-200 bg-white shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-raised)]">
      <Link href={href} className="flex flex-1 flex-col focus-visible:outline-none">
        <div className="relative aspect-square w-full overflow-hidden bg-slate-50">
          <ProductImage
            src={product.primaryImageUrl}
            alt={product.name}
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          />

          <div className="absolute start-2.5 top-2.5">
            {isAvailable ? (
              <Badge tone="success" className="bg-white/95 shadow-sm">
                متوفر
              </Badge>
            ) : (
              <Badge tone="muted" className="bg-white/95 shadow-sm">
                نفد من المخزون
              </Badge>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-1.5 p-3.5">
          {product.brand ? (
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              {product.brand}
            </p>
          ) : null}

          <h3 className="line-clamp-2 text-sm font-medium leading-snug text-slate-900 group-hover:text-brand-700">
            {product.name}
          </h3>

          {product.category ? (
            <p className="text-xs text-slate-500">{product.category.name}</p>
          ) : null}

          <p className="mt-auto pt-2 text-base font-semibold tabular text-slate-900">
            {formatMoney(product.sellingPrice, currencySymbol)}
            <span className="ms-1 text-xs font-normal text-slate-400">لكل {product.unit}</span>
          </p>
        </div>
      </Link>

      {orderLink ? (
        <div className="px-3.5 pb-3.5">
          <a
            href={orderLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-whatsapp text-sm font-medium text-white transition-colors hover:bg-whatsapp-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-whatsapp focus-visible:ring-offset-2"
            aria-label={`اسأل عن ${product.name} على واتساب`}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            اسأل على واتساب
          </a>
        </div>
      ) : null}
    </article>
  );
}

/** A single-line row, used where a grid would be too heavy. */
export function ProductCompactRow({
  product,
  currencySymbol,
}: {
  product: PublicProductListItem;
  currencySymbol: string;
}) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-slate-50"
    >
      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md border border-slate-200">
        <ProductImage src={product.primaryImageUrl} alt={product.name} sizes="44px" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-800">{product.name}</p>
        <p className="text-xs text-slate-500">
          {product.availability === 'available' ? 'متوفر' : 'نفد من المخزون'}
        </p>
      </div>
      <p className="shrink-0 text-sm font-semibold tabular text-slate-900">
        {formatMoney(product.sellingPrice, currencySymbol)}
      </p>
    </Link>
  );
}
