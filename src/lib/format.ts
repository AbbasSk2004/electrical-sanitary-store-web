/**
 * Formatting helpers.
 *
 * ## The one rule
 *
 * Money arrives from the API as a decimal **string** and is only ever converted to
 * a number to be *displayed*. No arithmetic happens here. Totals, margins and
 * COGS are computed by the backend, because a browser that does its own money maths
 * will eventually disagree with the ledger.
 *
 * ## The one convention: Latin digits, everywhere
 *
 * The interface is Arabic, but the digits are deliberately Western (`1`, `2`, `3`)
 * rather than Arabic-Indic (`١`, `٢`, `٣`) and are pinned here rather than left to
 * the browser's locale:
 *
 *   • Prices, profit figures and quantities are read side by side in the admin, and
 *     a column of digits only lines up if every one of them is the same digit set.
 *   • Product codes and phone numbers must stay easy to read aloud and to copy into
 *     WhatsApp. Arabic-Indic digits would make a code like `SCH-16A-1P` inconsistent
 *     with itself.
 *   • `ar-LB` alone would silently switch an Arabic-set browser to Arabic-Indic
 *     digits, so the numbering system is stated explicitly instead of inherited.
 *
 * Dates are the exception and are formatted for an Arabic reader (`ar-LB`): Arabic
 * month names with the same Latin digits.
 */

/** Latin digits and grouping, whatever locale the browser is set to. */
const NUMERIC_LOCALE = 'en-US';

/** Arabic month names, Latin digits — the convention described above. */
const DATE_LOCALE = 'ar-LB-u-nu-latn';

const formatCache = new Map<string, Intl.NumberFormat>();

function cachedFormatter(key: string, factory: () => Intl.NumberFormat): Intl.NumberFormat {
  const existing = formatCache.get(key);
  if (existing) {
    return existing;
  }
  const created = factory();
  formatCache.set(key, created);
  return created;
}

/**
 * Render a money value.
 *
 * `value` is a decimal string such as `"1234.50"`. A value that cannot be parsed is
 * shown as a dash rather than `NaN`, so a data bug is visible instead of looking
 * like a price of zero.
 */
export function formatMoney(
  value: string | number | null | undefined,
  currencySymbol = '$',
  options: { decimals?: number; signed?: boolean; showSymbol?: boolean } = {},
): string {
  const { decimals = 2, signed = false, showSymbol = true } = options;

  if (value === null || value === undefined || value === '') {
    return '—';
  }

  const numeric = typeof value === 'number' ? value : Number(value);

  if (!Number.isFinite(numeric)) {
    return '—';
  }

  const formatter = cachedFormatter(`money-${decimals}`, () =>
    new Intl.NumberFormat(NUMERIC_LOCALE, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }),
  );

  const body = formatter.format(Math.abs(numeric));
  const prefix = showSymbol ? currencySymbol : '';

  if (numeric < 0) {
    return `-${prefix}${body}`;
  }
  if (signed && numeric > 0) {
    return `+${prefix}${body}`;
  }

  return `${prefix}${body}`;
}

/** Plain counts: units sold, stock on hand, number of records. */
export function formatNumber(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }

  const numeric = typeof value === 'number' ? value : Number(value);

  if (!Number.isFinite(numeric)) {
    return '—';
  }

  return cachedFormatter('number', () => new Intl.NumberFormat(NUMERIC_LOCALE)).format(numeric);
}

/** A percentage that already arrived as a string from the API, e.g. `"41.5"`. */
export function formatPercent(value: string | number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }

  const numeric = typeof value === 'number' ? value : Number(value);

  if (!Number.isFinite(numeric)) {
    return '—';
  }

  return `${numeric.toFixed(decimals)}%`;
}

/** Quantities may be fractional in other shops; here they are whole units. */
export function formatQuantity(value: number | null | undefined, unit?: string): string {
  if (value === null || value === undefined) {
    return '—';
  }

  const formatted = formatNumber(value);
  return unit ? `${formatted} ${unit}` : formatted;
}

// ── Dates ─────────────────────────────────────────────────────────────────────

function toDate(value: string | Date | null | undefined): Date | undefined {
  if (!value) {
    return undefined;
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

const dateFormatter = new Intl.DateTimeFormat(DATE_LOCALE, {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat(DATE_LOCALE, {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** `16 أيلول 2026` */
export function formatDate(value: string | Date | null | undefined): string {
  const date = toDate(value);
  return date ? dateFormatter.format(date) : '—';
}

/** `16 أيلول 2026، 14:05` */
export function formatDateTime(value: string | Date | null | undefined): string {
  const date = toDate(value);
  return date ? dateTimeFormatter.format(date) : '—';
}

/**
 * `اليوم`, `أمس`, `قبل 3 أيام`, then a plain date.
 *
 * Recency is what the owner cares about on a dashboard, and "3 days ago" is read
 * faster than a date they have to subtract.
 */
export function formatRelativeDate(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) {
    return '—';
  }

  const startOfDay = (input: Date): number =>
    new Date(input.getFullYear(), input.getMonth(), input.getDate()).getTime();

  const daysApart = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86_400_000);

  if (daysApart === 0) return 'اليوم';
  if (daysApart === 1) return 'أمس';
  if (daysApart === -1) return 'غداً';
  if (daysApart > 1 && daysApart < 7) return `قبل ${daysApart} أيام`;

  return dateFormatter.format(date);
}

/** The `YYYY-MM-DD` form that `<input type="date">` requires. */
export function toDateInputValue(value: string | Date | null | undefined): string {
  const date = toDate(value) ?? new Date();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Turn a date-picker value into a full ISO instant.
 *
 * `<input type="date">` gives a bare calendar day in the *owner's* timezone. The
 * API works in instants, so the local start (or end) of that day is converted here,
 * where the browser knows the offset. This is why the API never has to guess what
 * "16 September" means.
 */
export function dateInputToInstant(value: string, edge: 'start' | 'end' = 'start'): string {
  const [year, month, day] = value.split('-').map(Number);

  const date =
    edge === 'start'
      ? new Date(year, month - 1, day, 0, 0, 0, 0)
      : new Date(year, month - 1, day, 23, 59, 59, 999);

  return date.toISOString();
}

/** Today as a date-picker value, in the owner's timezone. */
export function todayInputValue(): string {
  return toDateInputValue(new Date());
}
