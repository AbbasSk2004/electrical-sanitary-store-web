'use client';

import * as React from 'react';

import { formatMoney } from '@/lib/format';
import type { PublicStoreSettings } from '@/types/api';

/**
 * Store settings, available to any client component.
 *
 * Fetched once on the server (in the area's layout) and handed down as the initial
 * value, so the store name, WhatsApp number and currency are present on the very
 * first paint. The alternative — every component fetching settings itself — would
 * turn a page render into a waterfall of identical requests.
 *
 * The currency symbol lives here for the same reason: money is formatted in a dozen
 * components, and none of them should be guessing what the shop trades in.
 */

interface SettingsContextValue {
  settings: PublicStoreSettings;
  /** `$`, `LBP`, `€` — whatever the owner configured. */
  currencySymbol: string;
  /** `USD`, `LBP` — the ISO code, for labels that need to be unambiguous. */
  currencyCode: string;
  /** True when the owner has not set a WhatsApp number yet. */
  whatsappConfigured: boolean;
  /**
   * Default reorder level used to pre-fill a new product.
   *
   * Zero on the storefront, which has no business knowing the shop's inventory policy,
   * and the configured value in the admin, where it is genuinely useful.
   */
  defaultMinimumStock: number;
}

const SettingsContext = React.createContext<SettingsContextValue | null>(null);

/**
 * `settings` may be the public projection (the storefront) or the full admin
 * settings, which carry the internal reorder default. Taking the intersection keeps
 * both callers valid without a cast.
 */
export type SettingsProviderProps = PublicStoreSettings & { defaultMinimumStock?: number };

export function SettingsProvider({
  settings,
  children,
}: {
  settings: SettingsProviderProps;
  children: React.ReactNode;
}) {
  const value = React.useMemo<SettingsContextValue>(
    () => ({
      settings,
      currencySymbol: settings.currencySymbol || '$',
      currencyCode: settings.currencyCode || 'USD',
      whatsappConfigured: settings.whatsappNumber.trim().length > 0,
      defaultMinimumStock: settings.defaultMinimumStock ?? 0,
    }),
    [settings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = React.useContext(SettingsContext);

  if (!context) {
    throw new Error(
      'useSettings must be used inside a SettingsProvider. Both the public and the admin ' +
        'layout mount one; a component rendered outside those layouts has no store settings.',
    );
  }

  return context;
}

/**
 * Money formatting bound to the configured currency.
 *
 * Every money figure in the UI goes through this, so the symbol is read in one place
 * and a shop that trades in LBP does not need a code change. The return value is
 * memoised on the symbol so a large table is not re-creating the formatter per cell.
 */
export function useMoney(): (
  value: string | number | null | undefined,
  options?: { signed?: boolean; showSymbol?: boolean },
) => string {
  const { currencySymbol } = useSettings();

  return React.useCallback(
    (value, options) => formatMoney(value, currencySymbol, options),
    [currencySymbol],
  );
}
