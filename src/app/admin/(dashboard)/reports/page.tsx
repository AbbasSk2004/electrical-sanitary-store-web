'use client';

import { useQuery } from '@tanstack/react-query';
import { BarChart3, Download } from 'lucide-react';
import * as React from 'react';

import { SimpleBarChart } from '@/components/admin/charts';
import { StatCard, MOVEMENT_LABELS } from '@/components/admin/data-display';
import { LoadingBlock, PageHeader, QueryError } from '@/components/admin/screen';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Button } from '@/components/ui/button';
import { Input, NativeSelect } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableScroll,
} from '@/components/ui/table';
import { useSettings } from '@/components/settings-provider';
import { adminApi } from '@/lib/api/admin';
import { describeRange, RANGE_PRESETS, resolvePreset, type RangePresetKey, utcOffsetMinutes } from '@/lib/dates';
import { formatMoney, formatNumber, formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * Reports.
 *
 * ## One screen, five reports
 *
 * The owner does not think "I will open the purchase report"; they think "how did
 * last month go?". Splitting these into five separate pages under a sidebar section
 * would turn one question into a navigation decision, and would repeat the period
 * picker five times. A segmented control switches the report in place, and the period
 * is chosen once and applies to whichever report is showing.
 *
 * ## The period is always explicit
 *
 * Presets resolve to exact instants in the browser, because "this month" is a statement
 * about the owner's timezone and the API refuses to guess it. That is also why the same
 * period produces the same numbers wherever the server happens to be running.
 *
 * ## What is deliberately absent
 *
 * No pie charts, no sparklines in every card, no trend arrows computed from a single
 * comparison. The figures that answer the question are shown as figures; the two charts
 * that earn their place show daily movement over the chosen period.
 */

const REPORTS = [
  { key: 'profit', label: 'الأرباح' },
  { key: 'sales', label: 'المبيعات' },
  { key: 'purchases', label: 'المشتريات' },
  { key: 'inventory', label: 'المخزون' },
  { key: 'expenses', label: 'المصاريف' },
] as const;

type ReportKey = (typeof REPORTS)[number]['key'];

export default function ReportsPage() {
  const { currencySymbol } = useSettings();

  const [report, setReport] = React.useState<ReportKey>('profit');
  const [preset, setPreset] = React.useState<RangePresetKey>('this_month');
  const [customFrom, setCustomFrom] = React.useState('');
  const [customTo, setCustomTo] = React.useState('');

  // Resolve the period once per render; `useMemo` keeps the query key stable so a
  // re-render does not look like a new request.
  const period = React.useMemo(() => {
    if (preset === 'custom' && customFrom && customTo) {
      return {
        from: new Date(`${customFrom}T00:00:00`).toISOString(),
        to: new Date(`${customTo}T23:59:59.999`).toISOString(),
      };
    }

    const resolved = resolvePreset(preset === 'custom' ? 'this_month' : preset);
    return resolved;
  }, [preset, customFrom, customTo]);

  const query = {
    from: period.from,
    to: period.to,
    utcOffsetMinutes: utcOffsetMinutes(),
  };

  const profitQuery = useQuery({
    queryKey: ['admin', 'reports', 'profit', period.from, period.to],
    queryFn: () => adminApi.reports.profit({ from: period.from, to: period.to }),
    enabled: report === 'profit',
  });

  const salesQuery = useQuery({
    queryKey: ['admin', 'reports', 'sales', period.from, period.to],
    queryFn: () => adminApi.reports.sales(query),
    enabled: report === 'sales',
  });

  const purchasesQuery = useQuery({
    queryKey: ['admin', 'reports', 'purchases', period.from, period.to],
    queryFn: () => adminApi.reports.purchases(query),
    enabled: report === 'purchases',
  });

  const inventoryQuery = useQuery({
    queryKey: ['admin', 'reports', 'inventory', period.from, period.to],
    queryFn: () => adminApi.reports.inventory({ from: period.from, to: period.to }),
    enabled: report === 'inventory',
  });

  const expensesQuery = useQuery({
    queryKey: ['admin', 'reports', 'expenses', period.from, period.to],
    queryFn: () => adminApi.reports.expenses(query),
    enabled: report === 'expenses',
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="التقارير"
        description={`${describeRange(period.from, period.to)} · كل الأرقام يحسبها الخادم من العمليات المسجّلة.`}
        actions={
          <Button
            variant="secondary"
            icon={<Download className="h-4 w-4" />}
            onClick={() => window.print()}
          >
            طباعة
          </Button>
        }
      />

      {/* ── Controls ──────────────────────────────────────────────────────── */}
      <Card className="print-hidden">
        <CardContent className="flex flex-col gap-3 py-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="نوع التقرير">
            {REPORTS.map((option) => (
              <button
                key={option.key}
                type="button"
                role="tab"
                aria-selected={report === option.key}
                onClick={() => setReport(option.key)}
                className={cn(
                  'h-9 rounded-lg px-3.5 text-sm font-medium transition-colors',
                  report === option.key
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
              الفترة
              <NativeSelect
                value={preset}
                onChange={(event) => setPreset(event.target.value as RangePresetKey)}
                className="w-44"
              >
                {RANGE_PRESETS.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            </label>

            {preset === 'custom' ? (
              <>
                <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
                  من
                  <Input
                    type="date"
                    value={customFrom}
                    onChange={(event) => setCustomFrom(event.target.value)}
                    className="w-40"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
                  إلى
                  <Input
                    type="date"
                    value={customTo}
                    min={customFrom}
                    onChange={(event) => setCustomTo(event.target.value)}
                    className="w-40"
                  />
                </label>
              </>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* ── Profit ────────────────────────────────────────────────────────── */}
      {report === 'profit' ? (
        <>
          {profitQuery.isError ? (
            <QueryError error={profitQuery.error} onRetry={() => void profitQuery.refetch()} />
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="صافي المبيعات"
              value={money(profitQuery.data?.netSales, currencySymbol)}
              hint={
                profitQuery.data
                  ? `إجمالي ${formatMoney(profitQuery.data.grossSales, currencySymbol)} − مرتجعات ${formatMoney(profitQuery.data.salesReturns, currencySymbol)}`
                  : undefined
              }
              isLoading={profitQuery.isPending}
            />
            <StatCard
              label="تكلفة البضاعة المباعة"
              value={money(profitQuery.data?.cogs, currencySymbol)}
              hint="مجمّدة على التكلفة عند بيع كل صنف"
              isLoading={profitQuery.isPending}
            />
            <StatCard
              label="الربح الإجمالي"
              value={money(profitQuery.data?.grossProfit, currencySymbol)}
              hint={
                profitQuery.data?.hasSales
                  ? `هامش ${formatPercent(profitQuery.data.grossMarginPercent)}`
                  : undefined
              }
              tone="positive"
              isLoading={profitQuery.isPending}
            />
            <StatCard
              label="الربح الصافي"
              value={money(profitQuery.data?.netProfit, currencySymbol)}
              hint={
                profitQuery.data
                  ? `الربح الإجمالي − مصاريف ${formatMoney(profitQuery.data.expenses, currencySymbol)}`
                  : undefined
              }
              tone={profitQuery.data && Number(profitQuery.data.netProfit) < 0 ? 'negative' : 'positive'}
              isLoading={profitQuery.isPending}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>كيف يتكوّن الربح</CardTitle>
              </CardHeader>
              <CardContent>
                {profitQuery.isPending ? (
                  <Skeleton className="h-40 w-full" />
                ) : profitQuery.data ? (
                  <dl className="divide-y divide-slate-100">
                    <ProfitRow
                      label="المبيعات"
                      value={profitQuery.data.grossSales}
                      currencySymbol={currencySymbol}
                      emphasis
                    />
                    {Number(profitQuery.data.salesReturns) > 0 ? (
                      <ProfitRow
                        label="ناقص مرتجعات الزبائن"
                        value={profitQuery.data.salesReturns}
                        currencySymbol={currencySymbol}
                        negative
                      />
                    ) : null}
                    <ProfitRow
                      label="صافي المبيعات"
                      value={profitQuery.data.netSales}
                      currencySymbol={currencySymbol}
                      emphasis
                    />
                    <ProfitRow
                      label="ناقص تكلفة البضاعة المباعة"
                      value={profitQuery.data.cogs}
                      currencySymbol={currencySymbol}
                      negative
                    />
                    <ProfitRow
                      label="الربح الإجمالي"
                      value={profitQuery.data.grossProfit}
                      currencySymbol={currencySymbol}
                      emphasis
                    />
                    <ProfitRow
                      label="ناقص مصاريف التشغيل"
                      value={profitQuery.data.expenses}
                      currencySymbol={currencySymbol}
                      negative
                    />
                    <ProfitRow
                      label="الربح الصافي"
                      value={profitQuery.data.netProfit}
                      currencySymbol={currencySymbol}
                      emphasis
                    />
                  </dl>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>النشاط</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                {profitQuery.isPending ? (
                  <LoadingBlock lines={4} />
                ) : profitQuery.data ? (
                  <dl className="divide-y divide-slate-100">
                    <SimpleRow label="المبيعات المسجّلة" value={formatNumber(profitQuery.data.saleCount)} />
                    <SimpleRow label="المرتجعات المسجّلة" value={formatNumber(profitQuery.data.returnCount)} />
                    <SimpleRow label="الوحدات المباعة (صافي)" value={formatNumber(profitQuery.data.unitsSold)} />
                    <SimpleRow
                      label="متوسط البيع"
                      value={
                        profitQuery.data.saleCount > 0
                          ? formatMoney(
                              (
                                Number(profitQuery.data.grossSales) / profitQuery.data.saleCount
                              ).toFixed(2),
                              currencySymbol,
                            )
                          : '—'
                      }
                    />
                    <SimpleRow
                      label="الهامش الصافي"
                      value={
                        profitQuery.data.hasSales
                          ? formatPercent(profitQuery.data.netMarginPercent)
                          : '—'
                      }
                    />
                  </dl>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}

      {/* ── Sales ─────────────────────────────────────────────────────────── */}
      {report === 'sales' ? (
        <>
          {salesQuery.isError ? (
            <QueryError error={salesQuery.error} onRetry={() => void salesQuery.refetch()} />
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="إجمالي المبيعات"
              value={money(salesQuery.data?.grossSales, currencySymbol)}
              hint={salesQuery.data ? `${formatNumber(salesQuery.data.saleCount)} عملية بيع` : undefined}
              isLoading={salesQuery.isPending}
            />
            <StatCard
              label="المرتجعات"
              value={money(salesQuery.data?.salesReturns, currencySymbol)}
              hint={
                salesQuery.data
                  ? `${formatNumber(salesQuery.data.returnCount)} مرتجع · ${formatNumber(salesQuery.data.unitsReturned)} وحدة`
                  : undefined
              }
              isLoading={salesQuery.isPending}
            />
            <StatCard
              label="صافي المبيعات"
              value={money(salesQuery.data?.netSales, currencySymbol)}
              hint={salesQuery.data ? `${formatNumber(salesQuery.data.unitsSold)} وحدة مباعة` : undefined}
              isLoading={salesQuery.isPending}
            />
            <StatCard
              label="متوسط البيع"
              value={money(salesQuery.data?.averageSaleValue, currencySymbol)}
              hint="لكل عملية بيع مسجّلة"
              isLoading={salesQuery.isPending}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>المبيعات اليومية</CardTitle>
            </CardHeader>
            <CardContent>
              {salesQuery.isPending ? (
                <Skeleton className="h-48 w-full" />
              ) : (
                <SimpleBarChart
                  label="المبيعات اليومية"
                  currencySymbol={currencySymbol}
                  points={(salesQuery.data?.daily ?? []).map((row) => ({
                    date: row.date,
                    value: Number(row.sales),
                  }))}
                />
              )}
            </CardContent>
          </Card>
        </>
      ) : null}

      {/* ── Purchases ─────────────────────────────────────────────────────── */}
      {report === 'purchases' ? (
        <>
          {purchasesQuery.isError ? (
            <QueryError error={purchasesQuery.error} onRetry={() => void purchasesQuery.refetch()} />
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="المشتريات"
              value={money(purchasesQuery.data?.totalPurchases, currencySymbol)}
              hint={
                purchasesQuery.data
                  ? `${formatNumber(purchasesQuery.data.purchaseCount)} عملية شراء`
                  : undefined
              }
              isLoading={purchasesQuery.isPending}
            />
            <StatCard
              label="الوحدات المشتراة"
              value={formatNumber(purchasesQuery.data?.unitsPurchased)}
              hint="إجمالي الكمية المستلمة"
              isLoading={purchasesQuery.isPending}
            />
            <StatCard
              label="المرتجعات إلى الموردين"
              value={money(purchasesQuery.data?.totalReturns, currencySymbol)}
              hint={
                purchasesQuery.data
                  ? `${formatNumber(purchasesQuery.data.returnCount)} مرتجع`
                  : undefined
              }
              isLoading={purchasesQuery.isPending}
            />
            <StatCard
              label="صافي المشتريات"
              value={money(purchasesQuery.data?.netPurchases, currencySymbol)}
              hint="النقد الذي بقي في المخزون"
              isLoading={purchasesQuery.isPending}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>حسب المورّد</CardTitle>
              </CardHeader>
              <CardContent className="px-0 pb-2">
                {purchasesQuery.isPending ? (
                  <LoadingBlock lines={4} />
                ) : (purchasesQuery.data?.bySupplier.length ?? 0) === 0 ? (
                  <EmptyState title="لا مشتريات في هذه الفترة" className="py-8" />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {purchasesQuery.data?.bySupplier.map((row) => (
                      <li
                        key={row.supplierId ?? 'unknown'}
                        className="flex items-center justify-between gap-3 px-5 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm text-slate-800">{row.supplierName}</p>
                          <p className="text-xs text-slate-500">
                            {formatNumber(row.purchaseCount)} عملية شراء
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-medium tabular text-slate-900">
                          {formatMoney(row.total, currencySymbol)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>حسب المنتج</CardTitle>
              </CardHeader>
              <CardContent className="px-0 pb-2">
                {purchasesQuery.isPending ? (
                  <LoadingBlock lines={4} />
                ) : (purchasesQuery.data?.byProduct.length ?? 0) === 0 ? (
                  <EmptyState title="لا مشتريات في هذه الفترة" className="py-8" />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {purchasesQuery.data?.byProduct.map((row) => (
                      <li
                        key={row.productId}
                        className="flex items-center justify-between gap-3 px-5 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm text-slate-800">{row.name}</p>
                          <p className="text-xs text-slate-500">
                            {formatNumber(row.unitsPurchased)} {row.unit} مشتراة
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-medium tabular text-slate-900">
                          {formatMoney(row.total, currencySymbol)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}

      {/* ── Inventory ─────────────────────────────────────────────────────── */}
      {report === 'inventory' ? (
        <>
          {inventoryQuery.isError ? (
            <QueryError error={inventoryQuery.error} onRetry={() => void inventoryQuery.refetch()} />
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="قيمة المخزون"
              value={money(inventoryQuery.data?.inventoryValue, currencySymbol)}
              hint="بالتكلفة — النقد المحتجز في المخزون"
              isLoading={inventoryQuery.isPending}
            />
            <StatCard
              label="قيمة البيع بالتجزئة"
              value={money(inventoryQuery.data?.retailValue, currencySymbol)}
              hint="إذا بيع كله بسعر الكتالوج"
              isLoading={inventoryQuery.isPending}
            />
            <StatCard
              label="الربح الإجمالي المحتمل"
              value={money(inventoryQuery.data?.potentialGrossProfit, currencySymbol)}
              hint="قيمة البيع − قيمة التكلفة"
              tone="positive"
              isLoading={inventoryQuery.isPending}
            />
            <StatCard
              label="الوحدات المتوفرة"
              value={formatNumber(inventoryQuery.data?.totalUnits)}
              hint={
                inventoryQuery.data
                  ? `${formatNumber(inventoryQuery.data.activeProducts)} منتج فعّال`
                  : undefined
              }
              isLoading={inventoryQuery.isPending}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>مخزون منخفض</CardTitle>
                <Badge tone={inventoryQuery.data?.lowStockCount ? 'warning' : 'neutral'}>
                  {formatNumber(inventoryQuery.data?.lowStockCount ?? 0)}
                </Badge>
              </CardHeader>
              <CardContent className="px-0 pb-2">
                {inventoryQuery.isPending ? (
                  <LoadingBlock lines={4} />
                ) : (inventoryQuery.data?.lowStock.length ?? 0) === 0 ? (
                  <EmptyState title="لا شيء على وشك النفاد" className="py-8" />
                ) : (
                  <TableScroll>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableHeaderCell>المنتج</TableHeaderCell>
                          <TableHeaderCell numeric>المتوفر</TableHeaderCell>
                          <TableHeaderCell numeric>النقص</TableHeaderCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {inventoryQuery.data?.lowStock.map((row) => (
                          <TableRow key={row.id}>
                            <TableCell>
                              <span className="block max-w-[18rem] truncate text-sm text-slate-800">
                                {row.name}
                              </span>
                            </TableCell>
                            <TableCell numeric>
                              <span className="text-sm tabular text-slate-700">
                                {row.stockQuantity}
                              </span>
                            </TableCell>
                            <TableCell numeric>
                              <span className="text-sm font-medium tabular text-amber-700">
                                {row.shortfall}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableScroll>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>نفد من المخزون</CardTitle>
                <Badge tone={inventoryQuery.data?.outOfStockCount ? 'danger' : 'neutral'}>
                  {formatNumber(inventoryQuery.data?.outOfStockCount ?? 0)}
                </Badge>
              </CardHeader>
              <CardContent className="px-0 pb-2">
                {inventoryQuery.isPending ? (
                  <LoadingBlock lines={4} />
                ) : (inventoryQuery.data?.outOfStock.length ?? 0) === 0 ? (
                  <EmptyState title="كل الأصناف متوفرة" className="py-8" />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {inventoryQuery.data?.outOfStock.map((row) => (
                      <li key={row.id} className="px-5 py-3">
                        <p className="truncate text-sm text-slate-800">{row.name}</p>
                        <p className="text-xs text-slate-500">
                          {row.sku ?? 'بدون رمز'} · إعادة الطلب عند {row.minimumStock}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>حركات المخزون في هذه الفترة</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-2">
              {inventoryQuery.isPending ? (
                <LoadingBlock lines={5} />
              ) : (inventoryQuery.data?.movementsByType.length ?? 0) === 0 ? (
                <EmptyState title="لا حركات في هذه الفترة" className="py-8" />
              ) : (
                <TableScroll>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeaderCell>الحركة</TableHeaderCell>
                        <TableHeaderCell numeric>عدد المرات</TableHeaderCell>
                        <TableHeaderCell numeric>صافي الوحدات</TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {inventoryQuery.data?.movementsByType.map((row) => (
                        <TableRow key={row.type}>
                          <TableCell>
                            <span className="text-sm text-slate-800">
                              {MOVEMENT_LABELS[row.type].label}
                            </span>
                          </TableCell>
                          <TableCell numeric>
                            <span className="text-sm tabular text-slate-700">
                              {formatNumber(row.count)}
                            </span>
                          </TableCell>
                          <TableCell numeric>
                            <span className="text-sm tabular text-slate-700">
                              {formatNumber(row.units)}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableScroll>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}

      {/* ── Expenses ──────────────────────────────────────────────────────── */}
      {report === 'expenses' ? (
        <>
          {expensesQuery.isError ? (
            <QueryError error={expensesQuery.error} onRetry={() => void expensesQuery.refetch()} />
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="إجمالي المصاريف"
              value={money(expensesQuery.data?.totalExpenses, currencySymbol)}
              hint="كل التصنيفات"
              isLoading={expensesQuery.isPending}
            />
            <StatCard
              label="المصاريف المسجّلة"
              value={formatNumber(expensesQuery.data?.expenseCount)}
              hint="قيود هذه الفترة"
              isLoading={expensesQuery.isPending}
            />
            <StatCard
              label="أكبر تصنيف"
              value={expensesQuery.data?.byCategory[0]?.categoryName ?? '—'}
              hint={
                expensesQuery.data?.byCategory[0]
                  ? formatMoney(expensesQuery.data.byCategory[0].total, currencySymbol)
                  : undefined
              }
              isLoading={expensesQuery.isPending}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>حسب التصنيف</CardTitle>
              </CardHeader>
              <CardContent className="px-0 pb-2">
                {expensesQuery.isPending ? (
                  <LoadingBlock lines={5} />
                ) : (expensesQuery.data?.byCategory.length ?? 0) === 0 ? (
                  <EmptyState title="لا مصاريف في هذه الفترة" className="py-8" />
                ) : (
                  <TableScroll>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableHeaderCell>التصنيف</TableHeaderCell>
                          <TableHeaderCell numeric>عدد القيود</TableHeaderCell>
                          <TableHeaderCell numeric>الإجمالي</TableHeaderCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {expensesQuery.data?.byCategory.map((row) => (
                          <TableRow key={row.categoryId}>
                            <TableCell>
                              <span className="text-sm text-slate-800">{row.categoryName}</span>
                            </TableCell>
                            <TableCell numeric>
                              <span className="text-sm tabular text-slate-700">
                                {formatNumber(row.count)}
                              </span>
                            </TableCell>
                            <TableCell numeric>
                              <span className="text-sm font-medium tabular text-slate-900">
                                {formatMoney(row.total, currencySymbol)}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableScroll>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>المصاريف اليومية</CardTitle>
              </CardHeader>
              <CardContent>
                {expensesQuery.isPending ? (
                  <Skeleton className="h-48 w-full" />
                ) : (
                  <SimpleBarChart
                    label="المصاريف اليومية"
                    currencySymbol={currencySymbol}
                    points={(expensesQuery.data?.daily ?? []).map((row) => ({
                      date: row.date,
                      value: Number(row.expenses),
                    }))}
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}

      <p className="flex items-start gap-2 text-xs text-slate-500">
        <BarChart3 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          يُحسب الربح من التكلفة المسجّلة على كل بند بيع، لا من التكلفة الحالية للمنتج. تغيير
          سعر أو تكلفة اليوم لا يغيّر ما حقّقته عملية بيع قديمة.
        </span>
      </p>
    </div>
  );
}

/** `useSettings` is a hook, so formatting is done through a tiny local helper. */
function money(value: string | undefined, symbol: string): string {
  return value === undefined ? '—' : formatMoney(value, symbol);
}

function ProfitRow({
  label,
  value,
  currencySymbol,
  negative = false,
  emphasis = false,
}: {
  label: string;
  value: string;
  currencySymbol: string;
  negative?: boolean;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <dt className={cn('text-sm', emphasis ? 'font-medium text-slate-800' : 'text-slate-600')}>
        {label}
      </dt>
      <dd
        className={cn(
          'text-sm tabular',
          emphasis ? 'font-semibold text-slate-900' : 'text-slate-700',
          negative && 'text-rose-700',
        )}
      >
        {negative ? '−' : ''}
        {formatMoney(value, currencySymbol)}
      </dd>
    </div>
  );
}

function SimpleRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd className="text-sm font-medium tabular text-slate-900">{value}</dd>
    </div>
  );
}
