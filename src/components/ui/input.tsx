import * as React from 'react';

import { cn } from '@/lib/utils';

/**
 * Text input.
 *
 * `text-base sm:text-sm` is not a typographic preference: iOS Safari zooms the whole
 * page when a focused input has a font size below 16px, which on a phone is
 * disorienting enough that people stop using the form. Full size on small screens,
 * compact on larger ones.
 *
 * `prefix` is omitted from the inherited props because HTML defines a `prefix`
 * attribute (an RDFa leftover) as a `string`; without the omission this component's
 * `ReactNode` adornment would collide with it.
 */
export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  /** Leading adornment, e.g. a currency symbol. */
  prefix?: React.ReactNode;
  /** Trailing adornment, e.g. a unit such as "units" or "%". */
  suffix?: React.ReactNode;
  /** Renders the error styling and wires up `aria-invalid`. */
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, type = 'text', prefix, suffix, hasError = false, ...props },
  ref,
) {
  const input = (
    <input
      ref={ref}
      type={type}
      aria-invalid={hasError || undefined}
      className={cn(
        'h-11 w-full rounded-lg border bg-white px-3 text-base text-slate-900 shadow-sm transition-colors sm:h-10 sm:text-sm',
        'placeholder:text-slate-400',
        'focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20',
        'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
        // Mobile keyboards: numeric fields should not offer a QWERTY layout.
        type === 'number' && 'tabular',
        hasError
          ? 'border-rose-400 focus-visible:border-rose-500 focus-visible:ring-rose-500/20'
          : 'border-slate-300 hover:border-slate-400',
        prefix && 'ps-8',
        suffix && 'pe-14',
        className,
      )}
      {...props}
    />
  );

  if (!prefix && !suffix) {
    return input;
  }

  return (
    <div className="relative">
      {prefix ? (
        <span
          className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-sm text-slate-500"
          aria-hidden="true"
        >
          {prefix}
        </span>
      ) : null}

      {input}

      {suffix ? (
        <span
          className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs text-slate-500"
          aria-hidden="true"
        >
          {suffix}
        </span>
      ) : null}
    </div>
  );
});

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { hasError?: boolean }
>(function Textarea({ className, hasError = false, rows = 3, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={hasError || undefined}
      className={cn(
        'w-full rounded-lg border bg-white px-3 py-2 text-base text-slate-900 shadow-sm transition-colors sm:text-sm',
        'placeholder:text-slate-400',
        'focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20',
        'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
        hasError
          ? 'border-rose-400 focus-visible:border-rose-500 focus-visible:ring-rose-500/20'
          : 'border-slate-300 hover:border-slate-400',
        className,
      )}
      {...props}
    />
  );
});

/** Native select, styled to match. Used where a Radix listbox would be overkill. */
export const NativeSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }
>(function NativeSelect({ className, children, hasError = false, ...props }, ref) {
  return (
    <select
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        // The native chevron is a background image, and CSS has no logical
        // background-position, so the flip is the one place here that needs an
        // explicit `rtl:` variant: the arrow moves to the left edge, and the
        // padding that reserves room for it moves with it.
        'h-11 w-full appearance-none rounded-lg border bg-white bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat px-3 pe-9 text-base text-slate-900 shadow-sm transition-colors rtl:bg-[left_0.75rem_center] rtl:pe-3 rtl:ps-9 sm:h-10 sm:text-sm',
        "bg-[url(\"data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%2364748b' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3E%3C/svg%3E\")]",
        'focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20',
        'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
        hasError ? 'border-rose-400' : 'border-slate-300 hover:border-slate-400',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
});

/** Checkbox with a label. Native element, so keyboard and screen readers work. */
export const Checkbox = React.forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: React.ReactNode }
>(function Checkbox({ className, label, id, ...props }, ref) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;

  return (
    <div className={cn('flex items-start gap-2.5', className)}>
      <input
        ref={ref}
        id={inputId}
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-slate-900 focus-visible:ring-2 focus-visible:ring-brand-500/30"
        {...props}
      />
      <label htmlFor={inputId} className="text-sm leading-5 text-slate-700">
        {label}
      </label>
    </div>
  );
});
