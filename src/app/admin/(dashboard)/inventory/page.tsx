'use client';

import { useQuery } from '@tanstack/react-query';
import { Boxes, History, Plus, Warehouse } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';

import { StockStatusBadge } from '@/components/admin/data-display';
import {
  ListToolbar,
  LoadingRows,
  PageHeader,
  QueryError,
  SearchInput,
  TableEmptyState,
} from '@/components/admin/screen';
import { useSettings } from '@/components/settings-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/feedback';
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
import { formatMoney, formatNumber } from '@/lib/format';

/**
 * Current stock.
 *
 * This is the screen the owner opens when a customer asks "do you have it?", so it is
 * sorted by **lowest stock first**: the rows that need attention are at the top, and a
 * full shelf is never the first thing on screen.
 *
 * The inventory value shown is at **cost**, not at selling price. It is the cash
 * already spent on the goods on the shelf — which is what "how much is tied up in
 * stock?" actually means — and the summary card says so explicitly.
 */
export default function InventoryPage() {
  const { currencySymbol } = useSettings();

  const [search, setSearch] = React.useState('');
  const [stockStatus, setStockStatus] = React.useState('');
  const [includeInactive, setIncludeInactive] = React.useState('false');
  const [page, setPage] = React.useState(1);

  const summaryQuery = useQuery({
    queryKey: ['admin', 'inventory', 'summary'],
    queryFn: adminApi.inventory.summary,
  });

  const stockQuery = useQuery({
    queryKey: ['admin', 'inventory', { search, stockStatus, includeInactive, page }],
    queryFn: () =>
      adminApi.inventory.stock({
        search: search || undefined,
        stockStatus: stockStatus || undefined,
        includeInactive: includeInactive === 'true',
        page,
        pageSize: 10,
      }),
  });

  const summary = summaryQuery.data;
  const stock = stockQuery.data;
  const hasFilters = Boolean(search || stockStatus);

  return (
    <div className="space-y-5">
      <PageHeader
        title="المخزون"
        description="ما هو على الرف الآن. كل كمية هنا يمكن ردّها إلى عملية الشراء أو البيع أو التسوية التي أنتجتها."
        actions={
          <>
            <Button asChild variant="secondary" icon={<History className="h-4 w-4" />}>
              <Link href="/admin/inventory/adjustments">تسويات المخزون</Link>
            </Button>
            <Button asChild icon={<Plus className="h-4 w-4" />}>
              <Link href="/admin/inventory/adjustments">تسجيل جرد</Link>
            </Button>
          </>
        }
      />

      {/* ── Summary ───────────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="قيمة المخزون"
          value={summary ? formatMoney(summary.inventoryValue, currencySymbol) : undefined}
          hint="بالتكلفة — النقد المحتجز في المخزون"
          isLoading={summaryQuery.isPending}
        />
        <SummaryCard
          label="المنتجات"
          value={summary ? formatNumber(summary.totalProducts) : undefined}
          hint={summary ? `${formatNumber(summary.totalUnits)} وحدة متوفرة` : undefined}
          isLoading={summaryQuery.isPending}
        />
        <SummaryCard
          label="مخزون منخفض"
          value={summary ? formatNumber(summary.lowStockCount) : undefined}
          hint="عند حد إعادة الطلب أو أقل"
          tone={summary && summary.lowStockCount > 0 ? 'warning' : undefined}
          isLoading={summaryQuery.isPending}
        />
        <SummaryCard
          label="نفد من المخزون"
          value={summary ? formatNumber(summary.outOfStockCount) : undefined}
          hint="لا يمكن بيعه حالياً"
          tone={summary && summary.outOfStockCount > 0 ? 'danger' : undefined}
          isLoading={summaryQuery.isPending}
        />
      </div>

      <Card>
        <ListToolbar>
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="ابحث بالاسم أو الرمز أو العلامة…"
            className="sm:max-w-xs"
          />

          <div className="flex flex-1 flex-wrap gap-2">
            <NativeSelect
              value={stockStatus}
              onChange={(event) => {
                setStockStatus(event.target.value);
                setPage(1);
              }}
              aria-label="تصفية حسب مستوى المخزون"
              className="sm:w-44"
            >
              <option value="">كل مستويات المخزون</option>
              <option value="low_stock">مخزون منخفض</option>
              <option value="out_of_stock">نفد من المخزون</option>
              <option value="in_stock">متوفر</option>
            </NativeSelect>

            <NativeSelect
              value={includeInactive}
              onChange={(event) => {
                setIncludeInactive(event.target.value);
                setPage(1);
              }}
              aria-label="تضمين المنتجات غير الفعالة"
              className="sm:w-44"
            >
              <option value="false">المنتجات الفعالة</option>
              <option value="true">تضمين غير الفعالة</option>
            </NativeSelect>

            {hasFilters ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStockStatus('');
                  setPage(1);
                }}
              >
                مسح
              </Button>
            ) : null}
          </div>
        </ListToolbar>

        {stockQuery.isError ? (
          <div className="p-5">
            <QueryError error={stockQuery.error} onRetry={() => void stockQuery.refetch()} />
          </div>
        ) : (
          <TableScroll>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>المنتج</TableHeaderCell>
                  <TableHeaderCell className="hidden md:table-cell">التصنيف</TableHeaderCell>
                  <TableHeaderCell numeric>المتوفر</TableHeaderCell>
                  <TableHeaderCell numeric className="hidden lg:table-cell">
                    حد إعادة الطلب
                  </TableHeaderCell>
                  <TableHeaderCell numeric className="hidden lg:table-cell">
                    القيمة بالتكلفة
                  </TableHeaderCell>
                  <TableHeaderCell className="w-24">
                    <span className="sr-only">إجراءات</span>
                  </TableHeaderCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {stockQuery.isPending ? (
                  <LoadingRows rows={8} columns={6} />
                ) : (stock?.items.length ?? 0) === 0 ? (
                  <TableEmptyState
                    colSpan={6}
                    title={hasFilters ? 'لا نتائج مطابقة' : 'لا منتجات بعد'}
                    description={
                      hasFilters
                        ? 'جرّب بحثاً أو تصفية أخرى.'
                        : 'أضف منتجات لتبدأ تتبّع المخزون.'
                    }
                    action={
                      hasFilters ? undefined : (
                        <Button asChild size="sm">
                          <Link href="/admin/products/new">إضافة منتج</Link>
                        </Button>
                      )
                    }
                  />
                ) : (
                  stock?.items.map((item) => (
                    <TableRow key={item.id} interactive>
                      <TableCell>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${item.id}`}
                            className="block truncate text-sm font-medium text-slate-900 hover:text-brand-700"
                          >
                            {item.name}
                          </Link>
                          <p className="truncate text-xs text-slate-500">
                            {item.sku ?? 'بدون رمز'}
                            {item.isActive ? '' : ' · غير فعّال'}
                          </p>
                        </div>
                      </TableCell>

                      <TableCell className="hidden md:table-cell">
                        <span className="text-sm text-slate-600">
                          {item.category?.name ?? '—'}
                        </span>
                      </TableCell>

                      <TableCell numeric>
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-sm font-medium tabular text-slate-900">
                            {formatNumber(item.stockQuantity)}
                            <span className="ms-1 text-xs font-normal text-slate-400">
                              {item.unit}
                            </span>
                          </span>
                          <StockStatusBadge
                            status={item.stockStatus}
                            quantity={item.stockQuantity}
                          />
                        </div>
                      </TableCell>

                      <TableCell numeric className="hidden lg:table-cell">
                        <span className="text-sm tabular text-slate-500">
                          {formatNumber(item.minimumStock)}
                        </span>
                      </TableCell>

                      <TableCell numeric className="hidden lg:table-cell">
                        <span className="text-sm tabular text-slate-700">
                          {formatMoney(item.inventoryValue, currencySymbol)}
                        </span>
                      </TableCell>

                      <TableCell>
                        <Button asChild variant="secondary" size="sm">
                          <Link href={`/admin/inventory/adjustments?productId=${item.id}`}>
                            جرد
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableScroll>
        )}

        {stock ? (
          <Pagination meta={stock.meta} onPageChange={setPage} isFetching={stockQuery.isFetching} />
        ) : null}
      </Card>

      <div className="flex items-start gap-2 text-xs text-slate-500">
        <Warehouse className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <p>
          لا يتغيّر المخزون إلا عبر شراء أو بيع أو مرتجع أو جرد مسجّل. تعديل المنتج لا يحرّك
          أي كمية، لذا للأرقام هنا تفسير دائماً.
        </p>
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  tone,
  isLoading,
}: {
  label: string;
  value?: string;
  hint?: string;
  tone?: 'warning' | 'danger';
  isLoading: boolean;
}) {
  const toneClass =
    tone === 'danger'
      ? 'text-rose-700'
      : tone === 'warning'
        ? 'text-amber-700'
        : 'text-slate-900';

  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 py-4">
        <div className="min-w-0 space-y-1">
          <p className="truncate text-xs font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>
          {isLoading ? (
            <Skeleton className="h-7 w-24" />
          ) : (
            <p className={`text-2xl font-semibold tabular tracking-tight ${toneClass}`}>
              {value ?? '—'}
            </p>
          )}
          {hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <Boxes className="h-4 w-4" aria-hidden="true" />
        </span>
      </CardContent>
    </Card>
  );
}
