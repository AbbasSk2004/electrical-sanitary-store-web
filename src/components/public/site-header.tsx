'use client';

import { Menu, MessageCircle, Phone, Search, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as React from 'react';

import { StoreLogo } from '@/components/public/store-logo';
import { Button } from '@/components/ui/button';
import { useSettings } from '@/components/settings-provider';
import { whatsappLink, generalEnquiryMessage } from '@/lib/whatsapp';
import { cn } from '@/lib/utils';

/**
 * The storefront header.
 *
 * A client component for one reason: it needs to know the current path (to mark the
 * active link) and it owns the mobile menu's open state. Everything it renders that
 * is content — the store name, the phone number — comes from the settings handed
 * down by the server layout, so the header is never the thing that is still loading.
 *
 * On a phone it collapses to: logo, search, and a WhatsApp button. The menu holds
 * navigation and contact, because a shopping customer on a phone wants search and
 * contact far more often than they want a list of sections.
 */

const NAV_LINKS = [
  { href: '/products', label: 'المنتجات' },
  { href: '/categories', label: 'التصنيفات' },
  { href: '/contact', label: 'تواصل معنا' },
];

export function SiteHeader() {
  const { settings, whatsappConfigured } = useSettings();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = React.useState(false);

  // Any navigation closes the drawer. Without this, tapping a link inside the menu
  // would leave it covering the page the customer just asked for.
  React.useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const isActive = (href: string): boolean =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <StoreLogo logoUrl={settings.logoUrl} storeName={settings.storeName} />
          <span className="truncate text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
            {settings.storeName}
          </span>
        </Link>

        <nav className="ms-4 hidden items-center gap-1 md:flex" aria-label="التنقل الرئيسي">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={cn(
                'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive(link.href)
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <Link
            href="/products"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 md:hidden"
            aria-label="ابحث عن منتجات"
          >
            <Search className="h-5 w-5" />
          </Link>

          {settings.phone ? (
            <a
              href={`tel:${settings.phone.replace(/\s/g, '')}`}
              className="hidden items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 lg:flex"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              {settings.phone}
            </a>
          ) : null}

          {whatsappConfigured ? (
            <a
              href={whatsappLink(settings.whatsappNumber, generalEnquiryMessage(settings.storeName))}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-10 items-center gap-2 rounded-lg bg-whatsapp px-3.5 text-sm font-medium text-white transition-colors hover:bg-whatsapp-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-whatsapp focus-visible:ring-offset-2 sm:flex"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              واتساب
            </a>
          ) : null}

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 md:hidden"
            aria-expanded={menuOpen}
            aria-controls="public-mobile-menu"
            aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div
          id="public-mobile-menu"
          className="border-t border-slate-100 bg-white md:hidden"
        >
          <nav className="mx-auto max-w-7xl px-4 py-3 sm:px-6" aria-label="قائمة الجوال">
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      'block rounded-lg px-3 py-2.5 text-sm font-medium',
                      isActive(link.href)
                        ? 'bg-slate-100 text-slate-900'
                        : 'text-slate-700 hover:bg-slate-50',
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
              {settings.phone ? (
                <a
                  href={`tel:${settings.phone.replace(/\s/g, '')}`}
                  className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  {settings.phone}
                </a>
              ) : null}

              {whatsappConfigured ? (
                <Button
                  asChild
                  variant="whatsapp"
                  className="w-full"
                  icon={<MessageCircle className="h-4 w-4" />}
                >
                  <a
                    href={whatsappLink(
                      settings.whatsappNumber,
                      generalEnquiryMessage(settings.storeName),
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    راسلنا على واتساب
                  </a>
                </Button>
              ) : null}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
