import type { Metadata } from 'next';
import { IBM_Plex_Sans_Arabic, Inter } from 'next/font/google';
import * as React from 'react';

import { Providers } from '@/components/providers';
import { SITE_URL } from '@/lib/env';

import './globals.css';

/**
 * Root layout.
 *
 * Deliberately almost empty: it sets the font, the language and direction of the
 * document, the metadata base and the client providers, and nothing else. There is no
 * shared navigation or footer here because the storefront and the admin must not share
 * a shell — their chrome is the most visible expression of the boundary the whole
 * application is built around. Each area mounts its own layout.
 *
 * ## Two fonts, one stack
 *
 * The application is Arabic-only, so the document is `lang="ar" dir="rtl"` and the
 * Arabic face (IBM Plex Sans Arabic) is the one that carries the interface. Inter is
 * kept *first* in the stack and only ever renders Latin script — product codes, the
 * configured currency symbol, e-mail addresses, Latin brand names. Because Inter's
 * latin subset carries no Arabic glyphs, Arabic characters fall through to the Arabic
 * face automatically; neither text needs a language-specific class anywhere.
 */

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
});

export const metadata: Metadata = {
  // Makes every relative URL in metadata absolute — canonical links, Open Graph
  // images, the sitemap.
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'المتجر',
    template: '%s',
  },
  description: 'كتالوج المنتجات وإدارة المتجر.',
  formatDetection: {
    // A phone number in the footer should not become a blue link on iOS.
    telephone: false,
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  // `maximumScale` is deliberately not set: pinch-zoom must keep working, and
  // locking it is an accessibility failure.
  themeColor: '#ffffff',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    /*
     * `data-scroll-behavior="smooth"` is the framework-supported companion to the
     * `scroll-behavior: smooth` that `globals.css` sets on `html`. Next reads it to
     * know the page scrolls smoothly on purpose, so it can suppress that behaviour
     * during a client-side route transition — arriving mid-page on the previous
     * page's scroll offset otherwise animates a long, queued glide instead of
     * landing instantly at the top of the new page. Without the attribute Next warns,
     * because it cannot tell an intentional `smooth` from an accidental one.
     */
    <html
      lang="ar"
      dir="rtl"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${arabic.variable}`}
    >
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
