'use client';

import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import * as React from 'react';

import { cn } from '@/lib/utils';

/**
 * Row-action menu.
 *
 * Used for table row actions rather than a row of icon buttons: three small icons
 * crammed into a table cell is a mis-tap waiting to happen on a phone, and the menu
 * gives each action a label that reads as words instead of an ambiguous glyph.
 *
 * A destructive item is styled red and is never the first item, so a stray tap
 * lands on something harmless.
 */

export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

/**
 * The menu root, pinned to right-to-left.
 *
 * Radix resolves a content `align` of `start`/`end` against its own direction
 * context, which defaults to left-to-right **regardless of the document's `dir`**.
 * Fixing it here — once — is what keeps `align="end"` meaning "the trailing edge,
 * which is the left in this application" rather than opening the row menu off the
 * screen. Doing it at the root also means no caller has to remember.
 */
export function DropdownMenu({
  ...props
}: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Root>) {
  return <DropdownMenuPrimitive.Root dir="rtl" {...props} />;
}

export const DropdownMenuContent = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(function DropdownMenuContent({ className, sideOffset = 4, align = 'end', ...props }, ref) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        ref={ref}
        align={align}
        sideOffset={sideOffset}
        className={cn(
          'z-50 min-w-[11rem] overflow-hidden rounded-lg border border-slate-200 bg-white p-1 shadow-[var(--shadow-overlay)]',
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
});

export const DropdownMenuItem = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & { destructive?: boolean }
>(function DropdownMenuItem({ className, destructive = false, ...props }, ref) {
  return (
    <DropdownMenuPrimitive.Item
      ref={ref}
      className={cn(
        'flex cursor-pointer select-none items-center gap-2 rounded-md px-2.5 py-2 text-sm outline-none transition-colors',
        'data-[highlighted]:bg-slate-100',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        destructive
          ? 'text-rose-700 data-[highlighted]:bg-rose-50'
          : 'text-slate-700 data-[highlighted]:text-slate-900',
        className,
      )}
      {...props}
    />
  );
});

export function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      className={cn('my-1 h-px bg-slate-100', className)}
      {...props}
    />
  );
}

export function DropdownMenuLabel({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label>) {
  return (
    <DropdownMenuPrimitive.Label
      className={cn('px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400', className)}
      {...props}
    />
  );
}
