'use client';

import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { SettingsProvider } from '@/components/settings-provider';
import { Skeleton } from '@/components/ui/feedback';
import { adminApi } from '@/lib/api/admin';
import type { AdminStoreSettings } from '@/types/api';

/**
 * Store settings for the admin area.
 *
 * The storefront gets its settings from a server component; the admin cannot, because
 * the settings endpoint is authenticated and the admin is a client-rendered area. So
 * it is fetched here, once, and handed to the same `SettingsProvider` the storefront
 * uses — which is what lets `useMoney()` work identically on both surfaces.
 *
 * ## Why the children wait
 *
 * Rendering the admin before the currency is known would format every figure with a
 * fallback symbol and then visibly re-render them all. A brief, correctly shaped
 * skeleton is a smaller cost than a table of prices flickering from `$` to `LBP`.
 *
 * ## Why a failure degrades instead of blocking
 *
 * If the settings request fails, the admin would otherwise be unusable for a reason
 * that has nothing to do with what the owner came to do. It falls back to the defaults
 * and keeps working; every figure is still correct, only the symbol may be generic.
 */
export const ADMIN_SETTINGS_QUERY_KEY = ['admin', 'settings'] as const;

const FALLBACK_SETTINGS: AdminStoreSettings = {
  storeName: 'Store',
  tagline: '',
  description: '',
  logoUrl: '',
  // Nothing is stored, so nothing can be deleted on a later replacement.
  logoPublicId: '',
  whatsappNumber: '',
  phone: '',
  email: '',
  address: '',
  openingHours: '',
  currencyCode: 'USD',
  currencySymbol: '$',
  social: { facebook: '', instagram: '' },
  defaultMinimumStock: 0,
};

export function AdminSettingsProvider({ children }: { children: React.ReactNode }) {
  const { data, isPending } = useQuery({
    queryKey: ADMIN_SETTINGS_QUERY_KEY,
    queryFn: adminApi.settings.get,
    // Settings change rarely; a minute of staleness costs nothing and saves a
    // request on every navigation.
    staleTime: 60_000,
    // One retry is handled by the query client; a second failure falls through to
    // the fallback below rather than blocking the admin.
    retry: false,
  });

  if (isPending) {
    return (
      <div className="min-h-dvh bg-canvas p-6">
        <div className="mx-auto max-w-[1400px] space-y-4">
          <Skeleton className="h-8 w-56" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-24 w-full rounded-[var(--radius-card)]" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return <SettingsProvider settings={data ?? FALLBACK_SETTINGS}>{children}</SettingsProvider>;
}
