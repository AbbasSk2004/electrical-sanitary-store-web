'use client';

import * as React from 'react';

import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { shortDayLabel } from '@/lib/dates';

/**
 * The dashboard's trend chart.
 *
 * ## Why this is hand-drawn SVG rather than a charting library
 *
 * The dashboard needs exactly one chart: a handful of daily totals drawn as grouped
 * bars with a tooltip. Recharts (or similar) would add ~100kB of client JavaScript and
 * a version-compatibility surface with React 19, in exchange for features this screen
 * does not use — zooming, brushing, multiple axes, dozens of series.
 *
 * About 150 lines of SVG does the job, ships as part of the page, and is genuinely
 * readable by the next developer.
 *
 * ## Accessibility
 *
 * A chart is not accessible by default, so the same numbers are also available as a
 * table-like summary for a screen reader (`role="img"` with a descriptive label, plus
 * an off-screen list of the values). The visual is a convenience; the data is not
 * locked inside it.
 */

export interface ChartSeriesPoint {
  /** `YYYY-MM-DD`, already bucketed into the owner's local day. */
  date: string;
  sales: number;
  purchases: number;
  expenses: number;
}

const SERIES = [
  { key: 'sales' as const, label: 'المبيعات', className: 'fill-slate-900' },
  { key: 'purchases' as const, label: 'المشتريات', className: 'fill-sky-400' },
  { key: 'expenses' as const, label: 'المصاريف', className: 'fill-amber-400' },
];

export function TrendChart({
  points,
  currencySymbol,
  emptyMessage = 'لا نشاط في هذه الفترة.',
}: {
  points: ChartSeriesPoint[];
  currencySymbol: string;
  emptyMessage?: string;
}) {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);

  const max = React.useMemo(
    () =>
      points.reduce(
        (highest, point) => Math.max(highest, point.sales, point.purchases, point.expenses),
        0,
      ),
    [points],
  );

  if (points.length === 0 || max === 0) {
    return (
      <div className="flex h-56 items-center justify-center px-6 text-center text-sm text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  const activePoint = activeIndex === null ? undefined : points[activeIndex];

  return (
    <div className="space-y-3">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1">
        {SERIES.map((series) => (
          <span key={series.key} className="flex items-center gap-1.5 text-xs text-slate-600">
            <span
              className={cn('h-2.5 w-2.5 rounded-sm', series.className.replace('fill-', 'bg-'))}
              aria-hidden="true"
            />
            {series.label}
          </span>
        ))}
      </div>

      <div className="relative">
        <div
          className="flex h-52 items-end gap-[3px] border-b border-slate-200 pb-px"
          role="img"
          // The bars are flex children, so in a right-to-left document the earliest
          // day sits on the right — the axis labels below follow the same order.
          aria-label={`المبيعات والمشتريات والمصاريف اليومية خلال ${points.length} أيام. أعلى قيمة ${formatMoney(max, currencySymbol)}.`}
        >
          {points.map((point, index) => {
            const isActive = activeIndex === index;

            return (
              <div
                key={point.date}
                className="group relative flex h-full flex-1 items-end gap-px"
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(index)}
                onBlur={() => setActiveIndex(null)}
                tabIndex={0}
              >
                {SERIES.map((series) => {
                  const value = point[series.key];
                  const heightPercent = max === 0 ? 0 : (value / max) * 100;

                  return (
                    <span
                      key={series.key}
                      className={cn(
                        'min-h-px flex-1 rounded-t-sm transition-opacity',
                        series.className.replace('fill-', 'bg-'),
                        isActive ? 'opacity-100' : 'opacity-80',
                      )}
                      // A zero day gets no bar at all rather than a hairline that
                      // could be mistaken for a tiny amount.
                      style={{ height: value === 0 ? '0%' : `${Math.max(heightPercent, 1.5)}%` }}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* X axis: first, middle and last day, so it does not become a smear. */}
        <div className="mt-2 flex justify-between px-1 text-[11px] text-slate-400">
          <span>{shortDayLabel(points[0].date)}</span>
          {points.length > 2 ? (
            <span>{shortDayLabel(points[Math.floor(points.length / 2)].date)}</span>
          ) : null}
          <span>{shortDayLabel(points[points.length - 1].date)}</span>
        </div>

        {activePoint ? (
          <div
            className="pointer-events-none absolute -top-1 z-10 w-44 -translate-y-full rounded-lg border border-slate-200 bg-white p-2.5 shadow-[var(--shadow-overlay)]"
            style={{
              // Logical, not `left`: the tooltip must follow the bar it describes,
              // and the bar index counts from whichever edge the document starts at.
              insetInlineStart: `clamp(0px, calc(${((activeIndex ?? 0) / Math.max(points.length - 1, 1)) * 100}% - 5.5rem), calc(100% - 11rem))`,
            }}
            role="status"
          >
            <p className="mb-1 text-xs font-semibold text-slate-900">
              {shortDayLabel(activePoint.date)}
            </p>
            <dl className="space-y-0.5 text-xs">
              {SERIES.map((series) => (
                <div key={series.key} className="flex justify-between gap-3">
                  <dt className="text-slate-500">{series.label}</dt>
                  <dd className="font-medium tabular text-slate-800">
                    {formatMoney(activePoint[series.key], currencySymbol)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </div>

      {/* The same data, readable by assistive technology. */}
      <ul className="sr-only">
        {points.map((point) => (
          <li key={point.date}>
            {shortDayLabel(point.date)}: مبيعات {formatMoney(point.sales, currencySymbol)}، مشتريات{' '}
            {formatMoney(point.purchases, currencySymbol)}، مصاريف{' '}
            {formatMoney(point.expenses, currencySymbol)}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * A single-series bar chart, for the report pages.
 *
 * Same drawing approach, less to say: one measure over time, which is all a sales or
 * expense report needs to show at a glance.
 */
export function SimpleBarChart({
  points,
  currencySymbol,
  label,
  className,
}: {
  points: Array<{ date: string; value: number }>;
  currencySymbol: string;
  label: string;
  className?: string;
}) {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);

  const max = React.useMemo(
    () => points.reduce((highest, point) => Math.max(highest, point.value), 0),
    [points],
  );

  if (points.length === 0 || max === 0) {
    return (
      <div className="flex h-40 items-center justify-center text-sm text-slate-500">
        لا يوجد أي نشاط مسجّل في هذه الفترة.
      </div>
    );
  }

  const activePoint = activeIndex === null ? undefined : points[activeIndex];

  return (
    <div className={cn('space-y-2', className)}>
      <div className="relative">
        <div className="flex h-40 items-end gap-[3px] border-b border-slate-200" role="img" aria-label={label}>
          {points.map((point, index) => (
            <div
              key={point.date}
              className="flex h-full flex-1 items-end"
              onMouseEnter={() => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(null)}
            >
              <span
                className="w-full rounded-t-sm bg-slate-800 transition-colors hover:bg-slate-900"
                style={{ height: `${Math.max((point.value / max) * 100, 1.5)}%` }}
              />
            </div>
          ))}
        </div>

        {activePoint ? (
          <div className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-[var(--shadow-overlay)]">
            <span className="font-medium text-slate-900">
              {shortDayLabel(activePoint.date)}
            </span>
            <span className="ms-2 tabular text-slate-600">
              {formatMoney(activePoint.value, currencySymbol)}
            </span>
          </div>
        ) : null}
      </div>

      <div className="flex justify-between text-[11px] text-slate-400">
        <span>{shortDayLabel(points[0].date)}</span>
        <span>{shortDayLabel(points[points.length - 1].date)}</span>
      </div>

      <ul className="sr-only">
        {points.map((point) => (
          <li key={point.date}>
            {shortDayLabel(point.date)}: {formatMoney(point.value, currencySymbol)}
          </li>
        ))}
      </ul>
    </div>
  );
}
