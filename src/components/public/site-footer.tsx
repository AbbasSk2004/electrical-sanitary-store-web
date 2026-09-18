import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import Link from 'next/link';

import { FacebookIcon, InstagramIcon } from '@/components/public/social-icons';
import { generalEnquiryMessage, whatsappLink } from '@/lib/whatsapp';
import type { PublicStoreSettings } from '@/types/api';

/**
 * The storefront footer.
 *
 * A **server component**, and it takes `settings` as a prop rather than reading the
 * client context: nothing here is interactive, so shipping it as a client component
 * would add JavaScript to every page in exchange for nothing. This is the split the
 * whole storefront follows — server-render the content, add a client boundary only
 * where something must respond to a tap.
 *
 * It carries what a customer looks for when the catalogue did not answer their
 * question: where the shop is, when it is open, and how to reach it.
 */
export function SiteFooter({ settings }: { settings: PublicStoreSettings }) {
  const year = new Date().getFullYear();
  const whatsappConfigured = settings.whatsappNumber.trim().length > 0;

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">{settings.storeName}</h2>
            {settings.description ? (
              <p className="text-sm leading-relaxed text-slate-600">{settings.description}</p>
            ) : null}
            {settings.tagline ? (
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                {settings.tagline}
              </p>
            ) : null}
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">تصفّح</h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/products"
                  className="text-slate-600 transition-colors hover:text-slate-900"
                >
                  كل المنتجات
                </Link>
              </li>
              <li>
                <Link
                  href="/categories"
                  className="text-slate-600 transition-colors hover:text-slate-900"
                >
                  التصنيفات
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-slate-600 transition-colors hover:text-slate-900"
                >
                  تواصل وساعات العمل
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">زورونا</h2>
            <ul className="space-y-2.5 text-sm text-slate-600">
              {settings.address ? (
                <li className="flex gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <span>{settings.address}</span>
                </li>
              ) : null}
              {settings.openingHours ? (
                <li className="flex gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <span>{settings.openingHours}</span>
                </li>
              ) : null}
              {settings.phone ? (
                <li className="flex gap-2">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <a
                    href={`tel:${settings.phone.replace(/\s/g, '')}`}
                    className="transition-colors hover:text-slate-900"
                  >
                    {settings.phone}
                  </a>
                </li>
              ) : null}
              {settings.email ? (
                <li className="flex gap-2">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <a
                    href={`mailto:${settings.email}`}
                    className="break-all transition-colors hover:text-slate-900"
                  >
                    {settings.email}
                  </a>
                </li>
              ) : null}
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">كيف تطلب</h2>
            <p className="text-sm leading-relaxed text-slate-600">
              راسلنا على واتساب ونؤكد لك التوفّر والسعر. الدفع نقداً عند الاستلام أو التوصيل.
            </p>

            {whatsappConfigured ? (
              <a
                href={whatsappLink(
                  settings.whatsappNumber,
                  generalEnquiryMessage(settings.storeName),
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-whatsapp px-4 text-sm font-medium text-white transition-colors hover:bg-whatsapp-dark"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                تواصل على واتساب
              </a>
            ) : null}

            {settings.social.facebook || settings.social.instagram ? (
              <div className="flex items-center gap-3 pt-1">
                {settings.social.facebook ? (
                  <a
                    href={settings.social.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 transition-colors hover:text-slate-700"
                    aria-label="صفحة فيسبوك"
                  >
                    <FacebookIcon />
                  </a>
                ) : null}
                {settings.social.instagram ? (
                  <a
                    href={settings.social.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 transition-colors hover:text-slate-700"
                    aria-label="حساب إنستغرام"
                  >
                    <InstagramIcon />
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 sm:flex-row">
          <p className="text-xs text-slate-500">
            © {year} {settings.storeName}. جميع الحقوق محفوظة.
          </p>
          <p className="text-xs text-slate-400">
            الأسعار بـ{settings.currencyCode || 'USD'} · الاستلام من المتجر والتوصيل المحلي
          </p>
        </div>
      </div>
    </footer>
  );
}
