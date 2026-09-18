import type { Metadata } from 'next';
import * as React from 'react';

/**
 * Admin root layout.
 *
 * Intentionally almost empty: it exists to attach `noindex` metadata to everything
 * under `/admin` and to give the area a place to grow. The authenticated shell lives
 * in the `(dashboard)` route group, so that `/admin/login` — which must be reachable
 * without a session — sits outside it and cannot be trapped behind its own guard.
 *
 * That structure is the fix for the classic redirect loop: put the guard in the
 * `(dashboard)` layout, keep the login page as a sibling, and there is no arrangement
 * of routes in which the guard protects the page that satisfies it.
 */
export const metadata: Metadata = {
  title: {
    default: 'الإدارة',
    template: '%s · الإدارة',
  },
  // Belt and braces alongside `robots.txt`: an internal back-office must never be
  // indexed, even if a crawler reaches it from an external link.
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
