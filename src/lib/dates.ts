/**
 * Reporting periods.
 *
 * ## Why this file exists on the client
 *
 * The API deliberately refuses to interpret "this month": it works in exact
 * instants, because a calendar month is a statement about the *owner's* timezone
 * and only the browser knows that offset. Every preset below is therefore resolved
 * here, in the owner's timezone, and sent as a pair of ISO instants.
 *
 * A consequence worth stating plainly: the reports are correct for the shop's
 * local days even if the server runs in UTC, and they stay correct if the shop
 * moves or a customer travels.
 */

export type RangePresetKey =
  | 'today'
  | 'yesterday'
  | 'last7'
  | 'last30'
  | 'this_week'
  | 'this_month'
  | 'last_month'
  | 'this_year'
  | 'custom';

export interface DateRange {
  /** Inclusive start, as an ISO instant. */
  from: string;
  /** Inclusive end, as an ISO instant. */
  to: string;
}

export const RANGE_PRESETS: Array<{ key: RangePresetKey; label: string }> = [
  { key: 'today', label: 'اليوم' },
  { key: 'yesterday', label: 'أمس' },
  { key: 'last7', label: 'آخر 7 أيام' },
  { key: 'last30', label: 'آخر 30 يوماً' },
  { key: 'this_week', label: 'هذا الأسبوع' },
  { key: 'this_month', label: 'هذا الشهر' },
  { key: 'last_month', label: 'الشهر الماضي' },
  { key: 'this_year', label: 'هذه السنة' },
  { key: 'custom', label: 'فترة مخصّصة' },
];

const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);

const endOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);

const addDays = (date: Date, days: number): Date => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
};

/**
 * Week starts on Monday — the convention in Lebanon, and the one the owner will
 * assume when they pick "this week".
 */
const startOfWeek = (date: Date): Date => {
  const day = date.getDay(); // 0 = Sunday
  const daysSinceMonday = day === 0 ? 6 : day - 1;
  return startOfDay(addDays(date, -daysSinceMonday));
};

export function resolvePreset(key: RangePresetKey, now = new Date()): DateRange {
  switch (key) {
    case 'today':
      return { from: startOfDay(now).toISOString(), to: endOfDay(now).toISOString() };

    case 'yesterday': {
      const yesterday = addDays(now, -1);
      return {
        from: startOfDay(yesterday).toISOString(),
        to: endOfDay(yesterday).toISOString(),
      };
    }

    case 'last7':
      return { from: startOfDay(addDays(now, -6)).toISOString(), to: endOfDay(now).toISOString() };

    case 'last30':
      return { from: startOfDay(addDays(now, -29)).toISOString(), to: endOfDay(now).toISOString() };

    case 'this_week':
      return { from: startOfWeek(now).toISOString(), to: endOfDay(now).toISOString() };

    case 'this_month':
      return {
        from: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).toISOString(),
        to: endOfDay(now).toISOString(),
      };

    case 'last_month': {
      const firstOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      return {
        from: startOfDay(firstOfLastMonth).toISOString(),
        to: endOfDay(lastOfLastMonth).toISOString(),
      };
    }

    case 'this_year':
      return {
        from: new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0).toISOString(),
        to: endOfDay(now).toISOString(),
      };

    case 'custom':
    default:
      // A caller asking for `custom` must supply its own bounds; mid-month is a
      // neutral starting point rather than an empty range that would look broken.
      return {
        from: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).toISOString(),
        to: endOfDay(now).toISOString(),
      };
  }
}

/** The trailing window used by the dashboard trend chart. */
export function chartRange(days = 30, now = new Date()): DateRange {
  return {
    from: startOfDay(addDays(now, -(days - 1))).toISOString(),
    to: endOfDay(now).toISOString(),
  };
}

/**
 * The browser's offset from UTC, in minutes, for the report's day-bucketing.
 *
 * `getTimezoneOffset()` returns minutes *behind* UTC (UTC+3 gives -180), while the
 * API expects minutes to *add*, so the sign is inverted here — in one place, with
 * this comment, rather than at every call site.
 */
export function utcOffsetMinutes(now = new Date()): number {
  return -now.getTimezoneOffset();
}

/** The same date convention as `lib/format.ts`: Arabic months, Latin digits. */
const DATE_LOCALE = 'ar-LB-u-nu-latn';

/** `1 أيلول 2026 – 30 أيلول 2026`, or `كل الفترات` when no bounds were given. */
export function describeRange(from?: string | null, to?: string | null): string {
  if (!from && !to) {
    return 'كل الفترات';
  }

  const format = (value: string): string =>
    new Date(value).toLocaleDateString(DATE_LOCALE, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  if (from && to) {
    const fromDate = new Date(from);
    const toDate = new Date(to);

    // A single day reads better as one date than as a range.
    if (fromDate.toDateString() === toDate.toDateString()) {
      return format(from);
    }

    return `${format(from)} – ${format(to)}`;
  }

  return from ? `من ${format(from)}` : `حتى ${format(to as string)}`;
}

/** `1 أيلول` for a chart axis label. */
export function shortDayLabel(isoDay: string): string {
  // The API already bucketed this into a local calendar day, so parse it as a
  // plain date rather than letting `new Date()` reinterpret it as UTC midnight.
  const [year, month, day] = isoDay.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(DATE_LOCALE, {
    day: 'numeric',
    month: 'short',
  });
}

export { startOfDay, endOfDay, addDays, startOfWeek };
