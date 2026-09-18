import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import * as React from 'react';

import { cn } from '@/lib/utils';

/**
 * Inline messages, loading placeholders and empty states.
 *
 * These exist as named components because "what does this look like when there is
 * nothing to show?" is a design decision, not an afterthought. Every list, table and
 * report in this application has all four states — loading, empty, error, and full —
 * and they are all built from the pieces below so they look the same wherever the
 * owner meets them.
 */

const alertTones = {
  info: {
    wrapper: 'border-sky-200 bg-sky-50 text-sky-900',
    icon: 'text-sky-500',
    Icon: Info,
  },
  success: {
    wrapper: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    icon: 'text-emerald-600',
    Icon: CheckCircle2,
  },
  warning: {
    wrapper: 'border-amber-200 bg-amber-50 text-amber-900',
    icon: 'text-amber-600',
    Icon: TriangleAlert,
  },
  error: {
    wrapper: 'border-rose-200 bg-rose-50 text-rose-900',
    icon: 'text-rose-500',
    Icon: AlertCircle,
  },
} as const;

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: keyof typeof alertTones;
  title?: string;
  /** Hides the icon when the message is part of a form rather than an event. */
  hideIcon?: boolean;
}

export function Alert({
  tone = 'info',
  title,
  hideIcon = false,
  className,
  children,
  ...props
}: AlertProps) {
  const { wrapper, icon, Icon } = alertTones[tone];

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex gap-2.5 rounded-lg border px-3.5 py-3 text-sm', wrapper, className)}
      {...props}
    >
      {hideIcon ? null : <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', icon)} aria-hidden="true" />}
      <div className="min-w-0 flex-1 space-y-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <div className="leading-relaxed text-current/90">{children}</div> : null}
      </div>
    </div>
  );
}

/** A pulsing placeholder in the shape of the content that is coming. */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-md bg-slate-200/70', className)}
      {...props}
    />
  );
}

/** A block of shimmering rows, sized to sit inside a table body. */
export function TableSkeleton({ rows = 5, columns }: { rows?: number; columns: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <tr key={rowIndex} className="border-b border-slate-100 last:border-0">
          {Array.from({ length: columns }).map((__, columnIndex) => (
            <td key={columnIndex} className="px-3 py-3.5">
              <Skeleton className={cn('h-4', columnIndex === 0 ? 'w-40' : 'w-16')} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 px-6 py-12 text-center',
        className,
      )}
    >
      {icon ? (
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          {icon}
        </div>
      ) : null}
      <div className="space-y-1">
        <p className="text-sm font-medium text-slate-900">{title}</p>
        {description ? (
          <p className="mx-auto max-w-sm text-sm leading-relaxed text-slate-500">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
