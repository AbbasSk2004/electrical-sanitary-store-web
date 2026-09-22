import type { Metadata } from 'next';
import * as React from 'react';

import { SiteFooter } from '@/components/public/site-footer';
import { SiteHeader } from '@/components/public/site-header';
import { SettingsProvider } from '@/components/settings-provider';
import { settingsApi } from '@/lib/api/public';
import { getFaviconUrl, getSocialImageUrl } from '@/lib/logo-url';

/**
 * The storefront shell.
 *
 * ## Why this is a route group and not a path prefix
 *
 * `(public)` adds no URL segment, so the catalogue lives at `/products` rather than
 * `/public/products`. The grouping exists purely to give the storefront its own
 * layout — header, footer, settings provider — and to keep it structurally separate
 * from `/admin`, which mounts a completely different shell.
 *
 * ## Server-rendered, with one client boundary
 *
 * Settings are fetched here, on the server, and passed down. The only client
 * component in the shell is the header, and only because it needs the active path and
 * a mobile menu. Everything else — the footer, the pages — renders on the server.
 *
 * ## Caching
 *
 * `settingsApi` and its neighbours set a revalidation window per resource (see
 * `lib/api/public/`). The practical effect: the storefront serves from cache and a
 * change made in the admin appears immediately — the admin's own write expires the
 * tag (see `lib/cache/public-cache.ts`) — without every customer's page view waiting
 * on the database.
 */
export async function generateMetadata(): Promise<Metadata> {
  const settings = await settingsApi.get();

  const title = settings.tagline
    ? `${settings.storeName} — ${settings.tagline}`
    : settings.storeName;

  // Built from the settings already fetched above, so the tab icon costs no extra
  // request. Each is `undefined` when no logo is set, which leaves the tag out of the
  // head rather than pointing the browser at an empty URL.
  const iconUrl = getFaviconUrl(settings.logoUrl);
  const appleIconUrl = getFaviconUrl(settings.logoUrl, 180);
  const socialImageUrl = getSocialImageUrl(settings.logoUrl);

  return {
    title: {
      default: title,
      template: `%s · ${settings.storeName}`,
    },
    description:
      settings.description ||
      `تصفّح كتالوج المنتجات في ${settings.storeName} واطلب عبر واتساب.`,
    // The logo the owner set, in the browser tab and on a saved-to-home-screen icon.
    // Deliberately not a file under `app/`: a file convention takes this slot from the
    // metadata field and freezes it at build time, which is the bug this replaces.
    icons: iconUrl
      ? {
          icon: [{ url: iconUrl, type: 'image/png', sizes: '64x64' }],
          apple: appleIconUrl
            ? [{ url: appleIconUrl, type: 'image/png', sizes: '180x180' }]
            : undefined,
        }
      : undefined,
    // The storefront is meant to be found. `/admin` overrides this to `noindex`.
    robots: { index: true, follow: true },
    openGraph: {
      type: 'website',
      siteName: settings.storeName,
      title,
      description: settings.description || undefined,
      images: socialImageUrl
        ? [{ url: socialImageUrl, width: 1200, height: 630, alt: settings.storeName }]
        : undefined,
    },
    twitter: {
      card: 'summary',
      title,
      description: settings.description || undefined,
      images: socialImageUrl ? [socialImageUrl] : undefined,
    },
    alternates: {
      canonical: '/',
    },
  };
}

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const settings = await settingsApi.get();

  return (
    <SettingsProvider settings={settings}>
      <div className="flex min-h-dvh flex-col bg-canvas">
        {/* Keyboard users land here first and can jump straight to the content. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg"
        >
          تخطَّ إلى المحتوى
        </a>

        <SiteHeader />

        <main id="main" className="flex-1">
          {children}
        </main>

        <SiteFooter settings={settings} />
      </div>
    </SettingsProvider>
  );
}
