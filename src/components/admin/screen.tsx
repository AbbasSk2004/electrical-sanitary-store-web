'use client';

import { Loader2, RefreshCw, Search, X } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Alert, EmptyState } from '@/components/ui/feedback';
import { ApiError } from '@/lib/api/api';
import { cn } from '@/lib/utils';

/**
 * Shared building blocks for admin screens.
 *
 * The point of this file is that every list in the admin — products, sales, purchases,
 * movements, expenses — answers the same four questions the same way: what is loading,
 * what is empty, what went wrong, and what is the page about. Written once here instead
 * of four times per screen, the owner learns the pattern on the first page and it holds
 * everywhere after that.
 */

/** Page title, description and actions. The first thing every screen renders. */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        'mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0 space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          {title}
        </h1>
        {description ? (
          <p className="max-w-3xl text-sm leading-relaxed text-slate-600">{description}</p>
        ) : null}
      </div>

      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

/**
 * Renders the loading, error and empty states of a query around its content.
 *
 * A screen that only handles the happy path shows a blank area while it loads and
 * nothing at all when a request fails — the two situations where the owner most needs
 * to know what is going on.
 */
export function QueryState<T>({
  isPending,
  error,
  data,
  isEmpty,
  loadingFallback,
  emptyState,
  onRetry,
  children,
}: {
  isPending: boolean;
  error: unknown;
  data: T | undefined;
  isEmpty?: (data: T) => boolean;
  loadingFallback: React.ReactNode;
  emptyState?: React.ReactNode;
  onRetry?: () => void;
  children: (data: T) => React.ReactNode;
}) {
  if (isPending) {
    return <>{loadingFallback}</>;
  }

  if (error) {
    return <QueryError error={error} onRetry={onRetry} />;
  }

  if (data === undefined) {
    return <QueryError error={new Error('لم تُعد البيانات.')} onRetry={onRetry} />;
  }

  if (isEmpty?.(data) && emptyState) {
    return <>{emptyState}</>;
  }

  return <>{children(data)}</>;
}

/**
 * Turn any thrown value into something the owner can act on.
 *
 * An `ApiError` already has a human-readable message from the API — "Not enough stock
 * for X. Available: 5, requested: 10." Passing that through verbatim is far more
 * useful than a generic failure notice, and it is why the API is written to produce
 * messages rather than codes.
 */
export function QueryError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { title, detail, isAuth } = describeError(error);

  return (
    <Alert tone="error" title={title}>
      <p>{detail}</p>
      {isAuth ? (
        <p className="mt-1.5">
          <a href="/admin/login" className="font-medium underline underline-offset-4">
            الانتقال إلى تسجيل الدخول
          </a>
        </p>
      ) : onRetry ? (
        <Button
          variant="secondary"
          size="sm"
          className="mt-2.5"
          onClick={onRetry}
          icon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          إعادة المحاولة
        </Button>
      ) : null}
    </Alert>
  );
}

function describeError(error: unknown): { title: string; detail: string; isAuth: boolean } {
  if (error instanceof ApiError) {
    if (error.isUnauthorized) {
      return {
        title: 'انتهت صلاحية الجلسة',
        detail: 'يرجى تسجيل الدخول من جديد للمتابعة.',
        isAuth: true,
      };
    }

    if (error.isForbidden) {
      return {
        title: 'تم رفض الطلب',
        detail:
          'رفض الخادم مصدر الطلب أو رمز الحماية (CSRF). أعد تحميل الصفحة وحاول مرة أخرى.',
        isAuth: false,
      };
    }

    if (error.isNotFound) {
      return { title: 'غير موجود', detail: error.message, isAuth: false };
    }

    if (error.isServiceUnavailable) {
      return {
        title: 'إحدى الخدمات التي يعتمد عليها النظام غير متاحة',
        detail: error.message,
        isAuth: false,
      };
    }

    return { title: 'لم تنجح العملية', detail: error.message, isAuth: false };
  }

  if (error instanceof TypeError) {
    // `fetch` rejects with a TypeError when the network is unreachable.
    return {
      title: 'تعذّر الوصول إلى الخادم',
      detail:
        'لم يستجب الخادم. تحقق من اتصالك، وإذا كنت تشغّل النظام محلياً فتأكد من أن الخادم يعمل.',
      isAuth: false,
    };
  }

  return {
    title: 'حدث خطأ ما',
    detail: error instanceof Error ? error.message : 'حدث خطأ غير متوقع.',
    isAuth: false,
  };
}

/** A shimmering block of rows, sized to sit inside a table body. */
export function LoadingRows({ rows = 5, columns }: { rows?: number; columns: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <tr key={rowIndex} className="border-b border-slate-100 last:border-0">
          {Array.from({ length: columns }).map((__, columnIndex) => (
            <td key={columnIndex} className="px-3 py-3.5">
              <div
                className={cn(
                  'h-4 animate-pulse rounded bg-slate-200/70',
                  columnIndex === 0 ? 'w-40' : 'w-16',
                )}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function LoadingBlock({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-3 p-5">
      {Array.from({ length: lines }).map((_, index) => (
        <div key={index} className="h-4 animate-pulse rounded bg-slate-200/70" />
      ))}
    </div>
  );
}

export function InlineSpinner({ label = 'جارٍ التنفيذ…' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-slate-500">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      {label}
    </span>
  );
}

/**
 * Search box with a debounce.
 *
 * The debounce matters: a search that fires on every keystroke would send a request
 * per character, and on a slow connection every one of those is a visible flicker.
 * 300ms is long enough to finish a word and short enough to feel immediate.
 */
export function SearchInput({
  value,
  onChange,
  placeholder = 'بحث…',
  className,
  autoFocus = false,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
}) {
  const [localValue, setLocalValue] = React.useState(value);

  // Keep in step when the caller resets the filter (for example on "Clear filters").
  React.useEffect(() => {
    setLocalValue(value);
  }, [value]);

  React.useEffect(() => {
    if (localValue === value) {
      return;
    }

    const timer = window.setTimeout(() => onChange(localValue), 300);
    return () => window.clearTimeout(timer);
    // `value` and `onChange` are intentionally omitted: re-running on every render
    // would restart the timer and the search would never fire.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localValue]);

  return (
    <div className={cn('relative', className)}>
      <Search
        className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
        aria-hidden="true"
      />
      <input
        type="search"
        value={localValue}
        onChange={(event) => setLocalValue(event.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label={placeholder}
        className="h-11 w-full rounded-lg border border-slate-300 bg-white px-9 text-base text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 hover:border-slate-400 focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20 sm:h-10 sm:text-sm"
      />
      {localValue ? (
        <button
          type="button"
          onClick={() => setLocalValue('')}
          className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="مسح البحث"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

/** The toolbar above a table: search, filters, and the primary action. */
export function ListToolbar({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 border-b border-slate-100 px-5 py-3 sm:flex-row sm:items-center',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Empty state sized for a table body. */
export function TableEmptyState({
  colSpan,
  title,
  description,
  action,
}: {
  colSpan: number;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <EmptyState title={title} description={description} action={action} />
      </td>
    </tr>
  );
}
