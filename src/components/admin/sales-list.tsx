'use client';

import { useQuery } from '@tanstack/react-query';
import { Plus, Receipt, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';

import { LoadingRows, PageHeader, QueryError, TableEmptyState } from '@/components/admin/screen';
import { useSettings } from '@/components/settings-provider';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableScroll,
} from '@/components/ui/table';
import { adminApi } from '@/lib/api/admin';
import { dateInputToInstant, formatDate, formatMoney, formatNumber } from '@/lib/format';
import { resolvePreset } from '@/lib/dates';

/**
 * The sales list, shared by `/admin/sales` and `/admin/sales/returns`.
 *
 * One component with a `mode` rather than two nearly identical pages: the date filter,
 * the pagination and the table scaffolding are the same, and duplicating them would
 * mean fixing every future bug twice.
 *
 * A row links to the sale it belongs to. For a return, that is the original sale —
 * which is where the return is shown next to the figures it reversed, and where the
 * owner can see the whole story rather than an isolated credit note.
 */
export function SalesListPage({ mode = 'sales' }: { mode?: 'sales' | 'returns' }) {
  const { currencySymbol } = useSettings();
  const isReturns = mode === 'returns';

  const [from, setFrom] = React.useState(resolvePreset('last30').from.slice(0, 10));
  const [to, setTo] = React.useState(new Date().toISOString().slice(0, 10));
  const [page, setPage] = React.useState(1);

  const range = {
    from: dateInputToInstant(from, 'start'),
    to: dateInputToInstant(to, 'end'),
  };

  const salesQuery = useQuery({
    queryKey: ['admin', 'sales', { from, to, page }],
    queryFn: () => adminApi.sales.list({ ...range, page, pageSize: 10 }),
    enabled: !isReturns,
  });

  const returnsQuery = useQuery({
    queryKey: ['admin', 'sales', 'returns', { from, to, page }],
    queryFn: () => adminApi.sales.returns({ ...range, page, pageSize: 10 }),
    enabled: isReturns,
  });

  const query = isReturns ? returnsQuery : salesQuery;

  return (
    <div className="space-y-5">
      <PageHeader
        title={isReturns ? 'مرتجعات المبيعات' : 'المبيعات'}
        description={
          isReturns
            ? 'بضاعة أعادها الزبائن. يرتفع المخزون ويحتفظ البيع الأصلي بسجله.'
            : 'مبيعات نقدية مسجّلة عند الصندوق. الإجماليات وتكلفة البضاعة يحسبها الخادم.'
        }
        actions={
          isReturns ? (
            <Button asChild variant="secondary" icon={<Receipt className="h-4 w-4" />}>
              <Link href="/admin/sales">كل المبيعات</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="secondary" icon={<RotateCcw className="h-4 w-4" />}>
                <Link href="/admin/sales/returns">المرتجعات</Link>
              </Button>
              <Button asChild icon={<Plus className="h-4 w-4" />}>
                <Link href="/admin/sales/new">تسجيل عملية بيع</Link>
              </Button>
            </>
          )
        }
      />

      <Card>
        <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-3 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-wrap gap-2">
            <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
              من
              <Input
                type="date"
                value={from}
                max={to}
                onChange={(event) => {
                  setFrom(event.target.value);
                  setPage(1);
                }}
                className="w-40"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
              إلى
              <Input
                type="date"
                value={to}
                min={from}
                onChange={(event) => {
                  setTo(event.target.value);
                  setPage(1);
                }}
                className="w-40"
              />
            </label>
          </div>
        </div>

        {query.isError ? (
          <div className="p-5">
            <QueryError error={query.error} onRetry={() => void query.refetch()} />
          </div>
        ) : (
          <TableScroll>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>التاريخ</TableHeaderCell>
                  <TableHeaderCell>المرجع</TableHeaderCell>
                  <TableHeaderCell className="hidden md:table-cell">
                    {isReturns ? 'السبب' : 'ملاحظة'}
                  </TableHeaderCell>
                  <TableHeaderCell numeric>الوحدات</TableHeaderCell>
                  <TableHeaderCell numeric className="hidden lg:table-cell">
                    المُرتجَع
                  </TableHeaderCell>
                  <TableHeaderCell numeric>الإجمالي</TableHeaderCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {query.isPending ? (
                  <LoadingRows rows={8} columns={6} />
                ) : (query.data?.items.length ?? 0) === 0 ? (
                  <TableEmptyState
                    colSpan={6}
                    title={isReturns ? 'لا مرتجعات في هذه الفترة' : 'لا مبيعات في هذه الفترة'}
                    description={
                      isReturns
                        ? 'تظهر المرتجعات هنا عندما يعيد الزبون بضاعة.'
                        : 'وسّع نطاق التاريخ، أو سجّل عملية بيع.'
                    }
                    action={
                      isReturns ? undefined : (
                        <Button asChild size="sm">
                          <Link href="/admin/sales/new">تسجيل عملية بيع</Link>
                        </Button>
                      )
                    }
                  />
                ) : (
                  query.data?.items.map((row) => {
                    const isReturnRow = 'reason' in row;
                    const date = isReturnRow ? row.returnDate : row.saleDate;
                    const important = isReturnRow ? row.reason : (row.notes ?? '');
                    // A sale knows how much has already been refunded; a return does not.
                    const returnedAmount = 'returnedAmount' in row ? row.returnedAmount : null;

                    // A return belongs to a sale; link there. A sale links to itself.
                    const saleId = isReturnRow ? row.saleId : row.id;
                    const href = saleId ? `/admin/sales/${saleId}` : undefined;

                    return (
                      <TableRow key={row.id} interactive>
                        <TableCell>
                          {href ? (
                            <Link
                              href={href}
                              className="text-sm text-slate-800 hover:text-brand-700"
                            >
                              {formatDate(date)}
                            </Link>
                          ) : (
                            <span className="text-sm text-slate-700">{formatDate(date)}</span>
                          )}
                        </TableCell>

                        <TableCell>
                          {href ? (
                            <Link
                              href={href}
                              className="font-mono text-xs text-slate-500 hover:text-brand-700"
                            >
                              {isReturns ? `RET-${row.id.slice(0, 6)}` : `SALE-${row.id.slice(0, 6)}`}
                            </Link>
                          ) : (
                            <span className="font-mono text-xs text-slate-500">
                              {`RET-${row.id.slice(0, 6)}`}
                            </span>
                          )}
                        </TableCell>

                        <TableCell className="hidden md:table-cell">
                          <span className="line-clamp-1 max-w-[22rem] text-sm text-slate-500">
                            {important || '—'}
                          </span>
                        </TableCell>

                        <TableCell numeric>
                          <span className="text-sm tabular text-slate-700">
                            {formatNumber(row.totalUnits)}
                          </span>
                        </TableCell>

                        <TableCell numeric className="hidden lg:table-cell">
                          <span className="text-sm tabular text-slate-500">
                            {returnedAmount === null
                              ? '—'
                              : formatMoney(returnedAmount, currencySymbol)}
                          </span>
                        </TableCell>

                        <TableCell numeric>
                          <span className="text-sm font-medium tabular text-slate-900">
                            {formatMoney(row.totalAmount, currencySymbol)}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableScroll>
        )}

        {query.data ? (
          <Pagination meta={query.data.meta} onPageChange={setPage} isFetching={query.isFetching} />
        ) : null}
      </Card>
    </div>
  );
}
