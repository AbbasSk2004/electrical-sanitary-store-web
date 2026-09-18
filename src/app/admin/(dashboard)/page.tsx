'use client';

import {
  AlertTriangle,
  Boxes,
  Package,
  Receipt,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Truck,
  Warehouse,
} from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';

import { TrendChart } from '@/components/admin/charts';
import { StatCard } from '@/components/admin/data-display';
import { LoadingBlock, PageHeader, QueryError } from '@/components/admin/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, Badge } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { useSettings } from '@/components/settings-provider';
import { adminApi } from '@/lib/api/admin';
import { chartRange, describeRange, resolvePreset, utcOffsetMinutes } from '@/lib/dates';
import { formatDate, formatMoney, formatNumber, formatRelativeDate } from '@/lib/format';
import { useQuery } from '@tanstack/react-query';

/**
 * The dashboard.
 *
 * ## What it is designed to answer
 *
 * "How is the shop doing right now, and what needs my attention?" — in that order.
 * The cards are the answer to the first question, the two lists to the second, and the
 * chart is context for the month. Anything that did not serve one of those was left
 * out; a dashboard that shows everything shows nothing.
 *
 * ## The period is the browser's "today"
 *
 * The API deliberately refuses to interpret "today" — only the browser knows the
 * owner's timezone. So the client computes today's exact boundaries and the last 30
 * days for the chart, and sends both as instants. A report that says "today's sales"
 * must mean the owner's today, not the server's.
 */
export default function DashboardPage() {
  const { currencySymbol } = useSettings();
  const money = React.useCallback(
    (value: string | number | null | undefined) => formatMoney(value, currencySymbol),
    [currencySymbol],
  );

  // Recomputed per render but memoised for the query key, so the query is stable
  // within a day and refreshes naturally the next morning.
  const { today, chart } = React.useMemo(
    () => ({ today: resolvePreset('today'), chart: chartRange(30) }),
    [],
  );

  const dashboardQuery = useQuery({
    queryKey: ['admin', 'dashboard', today.from, chart.from],
    queryFn: () =>
      adminApi.reports.dashboard({
        from: today.from,
        to: today.to,
        chartFrom: chart.from,
        chartTo: chart.to,
        // Buckets the chart into the owner's local days rather than UTC days.
        utcOffsetMinutes: utcOffsetMinutes(),
      }),
    // The dashboard is the first screen after login; a short stale window means
    // navigating back to it is instant, while a save elsewhere still refreshes it.
    staleTime: 15_000,
  });

  const data = dashboardQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="لوحة التحكم"
        description={`اليوم، ${formatDate(new Date())}. الأرقام تغطي ${describeRange(today.from, today.to)}.`}
        actions={
          <Button asChild variant="secondary">
            <Link href="/admin/reports">فتح التقارير</Link>
          </Button>
        }
      />

      {dashboardQuery.isError ? (
        <QueryError error={dashboardQuery.error} onRetry={() => void dashboardQuery.refetch()} />
      ) : null}

      {/* ── Today ─────────────────────────────────────────────────────────── */}
      <section aria-label="أرقام اليوم">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="مبيعات اليوم"
            value={money(data?.cards.sales)}
            hint={data ? `تم تسجيل ${formatNumber(data.cards.saleCount)} عملية بيع` : undefined}
            icon={ShoppingCart}
            isLoading={dashboardQuery.isPending}
          />
          <StatCard
            label="مشتريات اليوم"
            value={money(data?.cards.purchases)}
            hint="بضاعة دخلت المخزون"
            icon={Truck}
            isLoading={dashboardQuery.isPending}
          />
          <StatCard
            label="مصاريف اليوم"
            value={money(data?.cards.expenses)}
            hint="تكاليف التشغيل"
            icon={Receipt}
            isLoading={dashboardQuery.isPending}
          />
          <StatCard
            label="الربح الصافي اليوم"
            value={money(data?.cards.netProfit)}
            hint={
              data
                ? `إجمالي ${money(data.cards.grossProfit)} − مصاريف ${money(data.cards.expenses)}`
                : undefined
            }
            icon={data && Number(data.cards.netProfit) < 0 ? TrendingDown : TrendingUp}
            tone={
              data ? (Number(data.cards.netProfit) < 0 ? 'negative' : 'positive') : 'neutral'
            }
            isLoading={dashboardQuery.isPending}
          />
        </div>
      </section>

      {/* ── Stock position ────────────────────────────────────────────────── */}
      <section aria-label="وضع المخزون">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="قيمة المخزون"
            value={money(data?.inventory.inventoryValue)}
            hint="بالتكلفة — النقد المحتجز في المخزون"
            icon={Warehouse}
            isLoading={dashboardQuery.isPending}
          />
          <StatCard
            label="المنتجات"
            value={formatNumber(data?.inventory.totalProducts)}
            hint={
              data
                ? `${formatNumber(data.inventory.totalUnits)} وحدة على الرف`
                : undefined
            }
            icon={Package}
            isLoading={dashboardQuery.isPending}
          />
          <StatCard
            label="مخزون منخفض"
            value={formatNumber(data?.inventory.lowStockCount)}
            hint="عند حد إعادة الطلب أو أقل"
            icon={AlertTriangle}
            tone={data && data.inventory.lowStockCount > 0 ? 'warning' : 'neutral'}
            isLoading={dashboardQuery.isPending}
          />
          <StatCard
            label="نفد من المخزون"
            value={formatNumber(data?.inventory.outOfStockCount)}
            hint="لا يمكن بيعه حالياً"
            icon={Boxes}
            tone={data && data.inventory.outOfStockCount > 0 ? 'negative' : 'neutral'}
            isLoading={dashboardQuery.isPending}
          />
        </div>
      </section>

      {/* ── Trend + attention ─────────────────────────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>آخر 30 يوماً</CardTitle>
              <p className="mt-0.5 text-sm text-slate-500">
                المبيعات والمشتريات والمصاريف يوماً بيوم.
              </p>
            </div>
          </CardHeader>
          <CardContent>
            {dashboardQuery.isPending ? (
              <Skeleton className="h-56 w-full" />
            ) : (
              <TrendChart
                points={(data?.chart ?? []).map((point) => ({
                  date: point.date,
                  sales: Number(point.sales),
                  purchases: Number(point.purchases),
                  expenses: Number(point.expenses),
                }))}
                currencySymbol={currencySymbol}
                emptyMessage="لا مبيعات ولا مشتريات ولا مصاريف مسجّلة خلال آخر 30 يوماً."
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>يحتاج إلى متابعة</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            {dashboardQuery.isPending ? (
              <LoadingBlock lines={4} />
            ) : (data?.lowStock.length ?? 0) === 0 ? (
              <EmptyState
                title="لا شيء على وشك النفاد"
                description="كل المنتجات فوق حد إعادة الطلب."
                className="py-8"
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {data?.lowStock.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/products/${item.id}`}
                        className="block truncate text-sm font-medium text-slate-800 hover:text-brand-700"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        بقي {item.stockQuantity} · إعادة الطلب عند {item.minimumStock}
                      </p>
                    </div>
                    <Badge tone={item.stockQuantity <= 0 ? 'danger' : 'warning'}>
                      −{item.shortfall}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Best sellers + recent sales ───────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>الأكثر مبيعاً (30 يوماً)</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            {dashboardQuery.isPending ? (
              <LoadingBlock lines={5} />
            ) : (data?.topProducts.length ?? 0) === 0 ? (
              <EmptyState
                title="لا مبيعات بعد"
                description="تظهر الأكثر مبيعاً بعد تسجيل أول عملية بيع."
                className="py-8"
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {data?.topProducts.map((product) => (
                  <li
                    key={product.productId}
                    className="flex items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/admin/products/${product.productId}`}
                        className="block truncate text-sm font-medium text-slate-800 hover:text-brand-700"
                      >
                        {product.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {formatNumber(product.unitsSold)} {product.unit} مباعة
                      </p>
                    </div>
                    <div className="shrink-0 text-end">
                      <p className="text-sm font-medium tabular text-slate-900">
                        {money(product.revenue)}
                      </p>
                      <p className="text-xs tabular text-emerald-700">
                        ربح {money(product.grossProfit)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>أحدث المبيعات</CardTitle>
            <Link
              href="/admin/sales"
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              عرض الكل
            </Link>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            {dashboardQuery.isPending ? (
              <LoadingBlock lines={5} />
            ) : (data?.recentSales.length ?? 0) === 0 ? (
              <EmptyState
                title="لا مبيعات مسجّلة"
                description="سجّل عملية بيع وستظهر هنا."
                className="py-8"
                action={
                  <Button asChild size="sm">
                    <Link href="/admin/sales/new">تسجيل عملية بيع</Link>
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {data?.recentSales.map((sale) => (
                  <li key={sale.id}>
                    <Link
                      href={`/admin/sales/${sale.id}`}
                      className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800">
                          {formatRelativeDate(sale.saleDate)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatNumber(sale.lineCount)} بند ·{' '}
                          {formatNumber(sale.totalUnits)} وحدة
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-medium tabular text-slate-900">
                        {money(sale.totalAmount)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Recent purchases + expenses ───────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>أحدث المشتريات</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            {dashboardQuery.isPending ? (
              <LoadingBlock lines={4} />
            ) : (data?.recentPurchases.length ?? 0) === 0 ? (
              <EmptyState
                title="لا مشتريات مسجّلة"
                description="البضاعة المشتراة من مورّد تظهر هنا."
                className="py-8"
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {data?.recentPurchases.map((purchase) => (
                  <li key={purchase.id}>
                    <Link
                      href={`/admin/purchases/${purchase.id}`}
                      className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">
                          {purchase.supplierName ?? 'مورّد غير معروف'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatRelativeDate(purchase.purchaseDate)} ·{' '}
                          {formatNumber(purchase.totalUnits)} وحدة
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-medium tabular text-slate-900">
                        {money(purchase.totalAmount)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>أحدث المصاريف</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            {dashboardQuery.isPending ? (
              <LoadingBlock lines={4} />
            ) : (data?.recentExpenses.length ?? 0) === 0 ? (
              <EmptyState
                title="لا مصاريف مسجّلة"
                description="الإيجار والفواتير وباقي التكاليف تظهر هنا."
                className="py-8"
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {data?.recentExpenses.map((expense) => (
                  <li key={expense.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">
                        {expense.description}
                      </p>
                      <p className="text-xs text-slate-500">
                        {expense.categoryName ?? 'غير مصنّف'} ·{' '}
                        {formatRelativeDate(expense.expenseDate)}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-medium tabular text-slate-900">
                      {money(expense.amount)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
