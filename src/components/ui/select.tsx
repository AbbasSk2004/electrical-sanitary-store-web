'use client';

import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import * as React from 'react';

import { cn } from '@/lib/utils';

/**
 * Select control built on Radix.
 *
 * Radix rather than a native `<select>` for one reason that matters here: the
 * product and supplier pickers need to show more than a name — a SKU, the stock on
 * hand, the current cost — and a native `<option>` cannot render that. Where a
 * choice is genuinely simple (a filter with three values) the native control is used
 * instead, which is smaller and gives the phone its own picker.
 *
 * The search behaviour is not built in: a caller that needs it passes an input above
 * the list and filters the items, which keeps this component about selection.
 */

/**
 * The select root, pinned to right-to-left for the same reason as the menu root: a
 * popper-positioned Radix listbox resolves `align` against its direction context,
 * which does not follow the document's `dir` on its own.
 */
export function Select({
  ...props
}: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root dir="rtl" {...props} />;
}

export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;

export const SelectTrigger = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> & { hasError?: boolean }
>(function SelectTrigger({ className, children, hasError = false, ...props }, ref) {
  return (
    <SelectPrimitive.Trigger
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        'flex h-11 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-base text-slate-900 shadow-sm transition-colors sm:h-10 sm:text-sm',
        'placeholder:text-slate-400',
        'focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20',
        'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
        'data-[placeholder]:text-slate-400',
        hasError ? 'border-rose-400' : 'border-slate-300 hover:border-slate-400',
        className,
      )}
      {...props}
    >
      <span className="truncate text-start">{children}</span>
      <SelectPrimitive.Icon asChild>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
});

export const SelectContent = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(function SelectContent({ className, children, position = 'popper', ...props }, ref) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={ref}
        position={position}
        // Matches the width of the trigger, so a long product name cannot make the
        // list wider than the field it belongs to.
        className={cn(
          'relative z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[var(--shadow-overlay)]',
          position === 'popper' && 'mt-1',
          className,
        )}
        {...props}
      >
        <SelectPrimitive.Viewport className="max-h-72 overflow-y-auto p-1">
          {children}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
});

export const SelectItem = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(function SelectItem({ className, children, ...props }, ref) {
  return (
    <SelectPrimitive.Item
      ref={ref}
      className={cn(
        'relative flex cursor-pointer select-none items-center gap-2 rounded-md py-2 pe-3 ps-8 text-sm outline-none',
        'data-[highlighted]:bg-slate-100 data-[state=checked]:font-medium',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    >
      <span className="absolute start-2.5 flex h-4 w-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Check className="h-4 w-4 text-brand-600" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
});

export function SelectLabel({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400', className)}
      {...props}
    />
  );
}

export function SelectEmpty({ children }: { children: React.ReactNode }) {
  return <div className="px-3 py-6 text-center text-sm text-slate-500">{children}</div>;
}
