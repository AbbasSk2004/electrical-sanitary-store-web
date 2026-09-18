'use client';

import { useQuery } from '@tanstack/react-query';
import { Plus, RotateCcw, Truck } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';

import { LoadingRows, PageHeader, QueryError, TableEmptyState } from '@/components/admin/screen';
import { useSettings } from '@/components/settings-provider';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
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
import { resolvePreset } from '@/lib/dates';
import { dateInputToInstant, formatDate, formatMoney, formatNumber } from '@/lib/format';

/**
 * The purchasing list, shared by `/admin/purchases` and `/admin/purchases/returns`.
 *
 * Same shape as the sales list, deliberately: the owner moves between the two all day
 * and should not have to relearn where the date filter is. The `mode` switches the
 * endpoint and which columns carry meaning.
 */
export function PurchasesListPage({ mode = 'purchases' }: { mode?: 'purchases' | 'returns' }) {
  const { currencySymbol } = useSettings();
  const isReturns = mode === 'returns';

  const [from, setFrom] = React.useState(resolvePreset('last30').from.slice(0, 10));
  const [to, setTo] = React.useState(new Date().toISOString().slice(0, 10));
  const [supplierId, setSupplierId] = React.useState('');
  const [page, setPage] = React.useState(1);

  const range = {
    from: dateInputToInstant(from, 'start'),
    to: dateInputToInstant(to, 'end'),
  };

  const suppliersQuery = useQuery({
    queryKey: ['admin', 'suppliers', 'options'],
    queryFn: adminApi.suppliers.options,
    staleTime: 5 * 60_000,
  });

  const purchasesQuery = useQuery({
    queryKey: ['admin', 'purchases', { from, to, supplierId, page }],
    queryFn: () =>
      adminApi.purchases.list({
        ...range,
        supplierId: supplierId || undefined,
        page,
        pageSize: 10,
      }),
    enabled: !isReturns,
  });

  const returnsQuery = useQuery({
    queryKey: ['admin', 'purchases', 'returns', { from, to, supplierId, page }],
    queryFn: () =>
      adminApi.purchases.returns({
        ...range,
        supplierId: supplierId || undefined,
        page,
        pageSize: 10,
      }),
    enabled: isReturns,
  });

  const query = isReturns ? returnsQuery : purchasesQuery;

  return (
    <div className="space-y-5">
      <PageHeader
        title={isReturns ? 'مرتجعات المشتريات' : 'المشتريات'}
        description={
          isReturns
            ? 'بضاعة أُعيدت إلى المورّد. ينخفض المخزون بالتكلفة المدفوعة أصلاً.'
            : 'بضاعة دخلت المخزون. كل عملية شراء تعيد حساب متوسط التكلفة المرجّح لما تبيعه.'
        }
        actions={
          isReturns ? (
            <Button asChild variant="secondary" icon={<Truck className="h-4 w-4" />}>
              <Link href="/admin/purchases">كل المشتريات</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="secondary" icon={<RotateCcw className="h-4 w-4" />}>
                <Link href="/admin/purchases/returns">المرتجعات</Link>
              </Button>
              <Button asChild icon={<Plus className="h-4 w-4" />}>
                <Link href="/admin/purchases/new">تسجيل عملية شراء</Link>
              </Button>
            </>
          )
        }
      />

      <Card>
        <div className="flex flex-wrap items-end gap-2 border-b border-slate-100 px-5 py-3">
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

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
            المورّد
            <NativeSelect
              value={supplierId}
              onChange={(event) => {
                setSupplierId(event.target.value);
                setPage(1);
              }}
              className="w-52"
            >
              <option value="">كل الموردين</option>
              {suppliersQuery.data?.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </NativeSelect>
          </label>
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
                  <TableHeaderCell>المورّد</TableHeaderCell>
                  <TableHeaderCell className="hidden md:table-cell">
                    {isReturns ? 'السبب' : 'ملاحظة'}
                  </TableHeaderCell>
                  <TableHeaderCell numeric>الوحدات</TableHeaderCell>
                  <TableHeaderCell numeric>الإجمالي</TableHeaderCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {query.isPending ? (
                  <LoadingRows rows={8} columns={5} />
                ) : (query.data?.items.length ?? 0) === 0 ? (
                  <TableEmptyState
                    colSpan={5}
                    title={
                      isReturns
                        ? 'لا مرتجعات مشتريات في هذه الفترة'
                        : 'لا مشتريات في هذه الفترة'
                    }
                    description={
                      isReturns
                        ? 'المرتجعات إلى المورّد تظهر هنا.'
                        : 'وسّع نطاق التاريخ، أو سجّل عملية شراء.'
                    }
                    action={
                      isReturns ? undefined : (
                        <Button asChild size="sm">
                          <Link href="/admin/purchases/new">تسجيل عملية شراء</Link>
                        </Button>
                      )
                    }
                  />
                ) : (
                  query.data?.items.map((row) => {
                    const isReturnRow = 'reason' in row;
                    const date = isReturnRow ? row.returnDate : row.purchaseDate;
                    const supplier = row.supplier?.name ?? 'مورّد غير معروف';
                    const detail =
                      isReturnRow
                        ? row.reason
                        : (row as { notes?: string | null }).notes ?? '';

                    // A return links to its purchase; a purchase links to itself.
                    const purchaseId = isReturnRow ? row.purchaseId : row.id;
                    const href = purchaseId ? `/admin/purchases/${purchaseId}` : undefined;

                    return (
                      <TableRow key={row.id} interactive>
                        <TableCell>
                          {href ? (
                            <Link href={href} className="text-sm text-slate-800 hover:text-brand-700">
                              {formatDate(date)}
                            </Link>
                          ) : (
                            <span className="text-sm text-slate-700">{formatDate(date)}</span>
                          )}
                        </TableCell>

                        <TableCell>
                          <span className="text-sm font-medium text-slate-800">{supplier}</span>
                        </TableCell>

                        <TableCell className="hidden md:table-cell">
                          <span className="line-clamp-1 max-w-[22rem] text-sm text-slate-500">
                            {detail || '—'}
                          </span>
                        </TableCell>

                        <TableCell numeric>
                          <span className="text-sm tabular text-slate-700">
                            {formatNumber(row.totalUnits)}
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
