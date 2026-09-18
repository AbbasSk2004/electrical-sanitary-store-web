import * as React from 'react';

import { AdminSettingsProvider } from '@/components/admin/admin-settings-provider';
import { AdminShell } from '@/components/admin/admin-shell';

/**
 * The authenticated admin area.
 *
 * This is a route group, so it adds no URL segment: the dashboard is `/admin`, not
 * `/admin/(dashboard)`. The grouping is what lets `/admin/login` live *outside* the
 * guard — the single most important structural detail of the admin area, since a login
 * page inside its own guard can never be reached.
 *
 * The order of the two wrappers is deliberate: the shell establishes *who* is signed in
 * and stops at the login page when nobody is, and only then does the settings provider
 * fetch *what the shop is configured as*. Fetching settings first would send an
 * authenticated request from a page that may belong to a signed-out visitor.
 *
 * There is no server-side session check, and that is deliberate. The session is an
 * HttpOnly cookie only the API can validate; a server component would have to forward
 * the cookie and form a second, weaker opinion about who is signed in. There is one
 * authority, and it answers with a 401.
 */
export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell>
      <AdminSettingsProvider>{children}</AdminSettingsProvider>
    </AdminShell>
  );
}
