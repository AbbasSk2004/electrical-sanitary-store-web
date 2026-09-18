'use client';

import { AlertCircle, type LucideIcon } from 'lucide-react';
import * as React from 'react';

import { Badge, Card, CardContent, Dot } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { StockMovementType, StockStatus } from '@/types/api';

/**
 * The small, repeated pieces of the admin UI: figures, statuses and movement labels.
 *
 * Centralising them is what keeps the system coherent. A stock badge means the same
 * thing on the dashboard, the inventory list and a product page because it is the same
 * component with the same mapping — not three implementations that drift.
 */

/** A headline figure on the dashboard or a report. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'neutral',
  isLoading = false,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  tone?: 'neutral' | 'positive' | 'negative' | 'warning';
  isLoading?: boolean;
}) {
  const toneClasses = {
    neutral: 'text-slate-900',
    positive: 'text-emerald-700',
    negative: 'text-rose-700',
    warning: 'text-amber-700',
  } as const;

  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 py-4">
        <div className="min-w-0 space-y-1">
          <p className="truncate text-xs font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>

          {isLoading ? (
            <div className="h-7 w-24 animate-pulse rounded bg-slate-200/70" />
          ) : (
            <p className={cn('text-2xl font-semibold tabular tracking-tight', toneClasses[tone])}>
              {value}
            </p>
          )}

          {hint && !isLoading ? <p className="text-xs text-slate-500">{hint}</p> : null}
        </div>

        {Icon ? (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : null}
      </CardContent>
    </Card>
  );
}

/**
 * Stock level badge.
 *
 * The wording matters as much as the colour: "Out of stock" and "Low" tell the owner
 * what to do, whereas "0" and "3" make them compare numbers mentally.
 */
export function StockStatusBadge({
  status,
  quantity,
  showQuantity = false,
}: {
  status: StockStatus;
  quantity: number;
  showQuantity?: boolean;
}) {
  if (status === 'out_of_stock') {
    return (
      <Badge tone="danger">
        <Dot className="bg-rose-500" />
        نفد من المخزون
      </Badge>
    );
  }

  if (status === 'low_stock') {
    return (
      <Badge tone="warning">
        <Dot className="bg-amber-500" />
        منخفض{showQuantity ? ` · ${quantity}` : ''}
      </Badge>
    );
  }

  return (
    <Badge tone="success">
      <Dot className="bg-emerald-500" />
      {showQuantity ? quantity : 'متوفر'}
    </Badge>
  );
}

/** Active / inactive, used for products, categories and suppliers. */
export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return isActive ? <Badge tone="success">فعّال</Badge> : <Badge tone="muted">غير فعّال</Badge>;
}

/**
 * Type → label for the movement ledger.
 *
 * Exported so a screen that shows a movement type without the badge — the inventory
 * report groups by type — reads the same words instead of lower-casing the API's enum.
 */
export const MOVEMENT_LABELS: Record<StockMovementType, { label: string; tone: 'success' | 'danger' | 'info' | 'neutral' }> = {
  OPENING_STOCK: { label: 'رصيد افتتاحي', tone: 'info' },
  PURCHASE: { label: 'شراء', tone: 'success' },
  SALE: { label: 'بيع', tone: 'danger' },
  SALE_RETURN: { label: 'مرتجع بيع', tone: 'info' },
  PURCHASE_RETURN: { label: 'مرتجع شراء', tone: 'neutral' },
  ADJUSTMENT_IN: { label: 'تسوية بالزيادة', tone: 'info' },
  ADJUSTMENT_OUT: { label: 'تسوية بالنقصان', tone: 'neutral' },
};

export function MovementTypeBadge({ type }: { type: StockMovementType }) {
  const { label, tone } = MOVEMENT_LABELS[type];
  return <Badge tone={tone}>{label}</Badge>;
}

/**
 * A signed quantity, coloured by direction and prefixed with its sign.
 *
 * The sign is always shown, including for inflows: a bare "12" in a ledger column
 * leaves the reader to infer the direction from the type badge next to it.
 */
export function SignedQuantity({ value, unit }: { value: number; unit?: string }) {
  const isInflow = value > 0;

  return (
    <span
      className={cn(
        'font-medium tabular',
        isInflow ? 'text-emerald-700' : value < 0 ? 'text-rose-700' : 'text-slate-500',
      )}
    >
      {isInflow ? '+' : ''}
      {value}
      {unit ? <span className="ms-1 text-xs font-normal text-slate-400">{unit}</span> : null}
    </span>
  );
}

/**
 * Inline notice for a business rule the owner has just hit.
 *
 * Distinct from `Alert` in tone: this sits directly above the control it refers to, so
 * the explanation and the fix are in the same eyeline.
 */
export function InlineError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-900"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
      <span className="leading-relaxed">{message}</span>
    </div>
  );
}

/** A definition row, for detail pages. */
export function DetailRow({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex justify-between gap-4 py-2.5', className)}>
      <dt className="shrink-0 text-sm text-slate-500">{label}</dt>
      <dd className="min-w-0 text-end text-sm font-medium text-slate-800">{children}</dd>
    </div>
  );
}
