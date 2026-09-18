'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { PaginationMeta } from '@/lib/api/api';
import { formatNumber } from '@/lib/format';

/**
 * Pagination control.
 *
 * It reads "عرض 1–10 من 143" rather than a row of page numbers: the owner needs to
 * know how much there is and how far through it they are, and with server-side
 * paging a numeric pager mostly offers ways to land somewhere arbitrary. The window
 * itself (10 rows for admin lists) is decided by the caller and reported back in
 * `meta`, so this component never assumes a page size.
 *
 * Hidden entirely when there is nothing to page, so an empty list does not show
 * "Page 1 of 0".
 */
export function Pagination({
  meta,
  onPageChange,
  isFetching = false,
}: {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  isFetching?: boolean;
}) {
  if (meta.total === 0) {
    return null;
  }

  const first = (meta.page - 1) * meta.pageSize + 1;
  const last = Math.min(meta.page * meta.pageSize, meta.total);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 sm:flex-row">
      <p className="text-xs text-slate-500">
        عرض <span className="font-medium text-slate-700 tabular">{formatNumber(first)}</span>–
        <span className="font-medium text-slate-700 tabular">{formatNumber(last)}</span> من{' '}
        <span className="font-medium text-slate-700 tabular">{formatNumber(meta.total)}</span>
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(meta.page - 1)}
          disabled={!meta.hasPreviousPage || isFetching}
          // A chevron is directional: "back" points right in a right-to-left
          // document, so the glyph is mirrored rather than replaced by a second
          // icon that would have to be kept in sync.
          icon={<ArrowLeft className="h-3.5 w-3.5 rtl:-scale-x-100" />}
        >
          السابق
        </Button>

        <span className="px-1 text-xs text-slate-500 tabular">
          {meta.page} / {Math.max(meta.totalPages, 1)}
        </span>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(meta.page + 1)}
          disabled={!meta.hasNextPage || isFetching}
        >
          التالي
          <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
        </Button>
      </div>
    </div>
  );
}
