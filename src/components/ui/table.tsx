import * as React from 'react';

import { cn } from '@/lib/utils';

/**
 * Table primitives.
 *
 * Each part is exported separately rather than collapsed into one clever
 * `<DataTable rows columns />`, because the tables in this application are not
 * alike: the sales list needs a totals row, the inventory list needs a status
 * column that becomes a card section on mobile, the report tables need right-aligned
 * money. Composing primitives keeps each table readable instead of configured.
 *
 * `TableScroll` is the mobile contract: a wide table scrolls sideways *inside its
 * own container* rather than making the whole page scroll, so the sticky header and
 * the rest of the layout stay put.
 */

export function TableScroll({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  // `-mx-4` cancels the *mobile* content padding (`main` uses `px-4` below `sm`), so a
  // table that scrolls sideways reaches the edge of the screen and no further. It was
  // `-mx-5`, which overshot that padding by 4px on each side and made every list page
  // 8px wider than the viewport — a page that scrolls sideways because a table inside it
  // is allowed to.
  //
  // `contain-paint` is load-bearing. In a right-to-left document the wide table
  // overflows this box towards the *left*, and Chromium propagates that overflow to the
  // document even though this is a scroll container: with 18 products the products page
  // reported a 735px-wide document inside a 375px viewport and could be dragged
  // sideways by a pixel. Containment stops the overflow at this box — where it belongs,
  // since the table's own scrolling is unaffected — instead of reaching the page.
  return (
    <div
      className={cn('-mx-4 overflow-x-auto contain-paint px-4 sm:mx-0 sm:px-0', className)}
      {...props}
    />
  );
}

export function Table({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    // `text-start`, not `text-left`: in a right-to-left document the first column is
    // on the right, and a logical start keeps the alignment with the content.
    <table
      className={cn('w-full border-collapse text-start text-sm', className)}
      {...props}
    />
  );
}

export function TableHead({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn('border-b border-slate-200', className)} {...props} />;
}

export function TableBody({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('divide-y divide-slate-100', className)} {...props} />;
}

export function TableRow({
  className,
  interactive = false,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement> & { interactive?: boolean }) {
  return (
    <tr
      className={cn(
        interactive && 'cursor-pointer transition-colors hover:bg-slate-50',
        className,
      )}
      {...props}
    />
  );
}

export function TableHeaderCell({
  className,
  numeric = false,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) {
  return (
    <th
      scope="col"
      className={cn(
        'whitespace-nowrap px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500',
        numeric && 'text-end',
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({
  className,
  numeric = false,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) {
  return (
    <td
      className={cn(
        'px-3 py-3 align-middle text-slate-700',
        // Money and quantities line up column-wise only with tabular figures.
        numeric && 'text-end tabular',
        className,
      )}
      {...props}
    />
  );
}

export function TableEmpty({
  colSpan,
  children,
}: {
  colSpan: number;
  children: React.ReactNode;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-10">
        {children}
      </td>
    </tr>
  );
}
