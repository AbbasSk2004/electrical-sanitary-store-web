'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';

import { DetailRow } from '@/components/admin/data-display';
import { LoadingBlock, PageHeader, QueryError } from '@/components/admin/screen';
import { useSettings } from '@/components/settings-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, Skeleton } from '@/components/ui/feedback';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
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
import { ApiError } from '@/lib/api/api';
import { dateInputToInstant, formatDate, formatDateTime, formatMoney, formatNumber, todayInputValue } from '@/lib/format';
import type { SaleDetail } from '@/types/api';

/**
 * A saved sale.
 *
 * ## Why `unitCostAtSale` is shown
 *
 * It is the cost that applied when the goods left, and it is the reason an old sale's
 * profit does not move when a product's cost changes later. Showing it makes that
 * property visible instead of leaving the owner to take the profit figure on trust.
 *
 * ## Returns are recorded here, not on the sale
 *
 * The original sale is never edited. A return is a separate document that increases
 * stock and reverses revenue and cost at the figures originally booked, and it appears
 * below the sale it belongs to so both halves of the story are on one screen.
 */
export default function SaleDetailPage() {
  const params = useParams<{ id: string }>();
  const saleId = params.id;
  const { currencySymbol } = useSettings();
  const queryClient = useQueryClient();

  const [returnOpen, setReturnOpen] = React.useState(false);

  const saleQuery = useQuery({
    queryKey: ['admin', 'sales', saleId],
    queryFn: () => adminApi.sales.get(saleId),
    enabled: Boolean(saleId),
  });

  const sale = saleQuery.data;

  if (saleQuery.isPending) {
    return (
      <>
        <PageHeader title="عملية بيع" description="جارٍ التحميل…" />
        <Card>
          <LoadingBlock lines={6} />
        </Card>
      </>
    );
  }

  if (saleQuery.isError) {
    return (
      <>
        <PageHeader title="عملية بيع" />
        <QueryError error={saleQuery.error} onRetry={() => void saleQuery.refetch()} />
      </>
    );
  }

  if (!sale) {
    return null;
  }

  const hasReturnableUnits = sale.items.some((item) => item.quantity > 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title={`عملية بيع ${formatDate(sale.saleDate)}`}
        description={`سُجّلت ${formatDateTime(sale.createdAt)} · ${formatNumber(sale.totalUnits)} وحدة على ${formatNumber(sale.lineCount)} بند`}
        actions={
          <>
            <Button asChild variant="secondary" icon={<ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />}>
              <Link href="/admin/sales">كل المبيعات</Link>
            </Button>
            {hasReturnableUnits ? (
              <Button
                variant="secondary"
                icon={<RotateCcw className="h-4 w-4" />}
                onClick={() => setReturnOpen(true)}
              >
                تسجيل مرتجع
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>البنود</CardTitle>
          </CardHeader>

          <TableScroll>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>المنتج</TableHeaderCell>
                  <TableHeaderCell numeric>الكمية</TableHeaderCell>
                  <TableHeaderCell numeric>السعر</TableHeaderCell>
                  <TableHeaderCell numeric className="hidden lg:table-cell">
                    التكلفة عند البيع
                  </TableHeaderCell>
                  <TableHeaderCell numeric>إجمالي البند</TableHeaderCell>
                  <TableHeaderCell numeric className="hidden sm:table-cell">
                    الربح
                  </TableHeaderCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {sale.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Link
                        href={`/admin/products/${item.productId}`}
                        className="text-sm font-medium text-slate-900 hover:text-brand-700"
                      >
                        {item.productName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {item.productSku ?? 'بدون رمز'} · {item.quantity} {item.productUnit}
                      </p>
                    </TableCell>

                    <TableCell numeric>
                      <span className="text-sm tabular text-slate-700">{item.quantity}</span>
                    </TableCell>

                    <TableCell numeric>
                      <span className="text-sm tabular text-slate-700">
                        {formatMoney(item.unitPrice, currencySymbol)}
                      </span>
                    </TableCell>

                    <TableCell numeric className="hidden lg:table-cell">
                      <span
                        className="text-sm tabular text-slate-500"
                        title="متوسط التكلفة المرجّح عند البيع. لا يتغيّر إذا تغيّرت تكلفة المنتج لاحقاً."
                      >
                        {formatMoney(item.unitCostAtSale, currencySymbol, { decimals: 4 })}
                      </span>
                    </TableCell>

                    <TableCell numeric>
                      <span className="text-sm font-medium tabular text-slate-900">
                        {formatMoney(item.lineTotal, currencySymbol)}
                      </span>
                    </TableCell>

                    <TableCell numeric className="hidden sm:table-cell">
                      <span className="text-sm tabular text-emerald-700">
                        {formatMoney(item.grossProfit, currencySymbol)}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableScroll>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>الإجماليات</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <dl className="divide-y divide-slate-100">
                <DetailRow label="الإيرادات">
                  {formatMoney(sale.totals.revenue, currencySymbol)}
                </DetailRow>
                <DetailRow label="تكلفة البضاعة المباعة">
                  {formatMoney(sale.totals.cogs, currencySymbol)}
                </DetailRow>
                <DetailRow label="الربح الإجمالي">
                  <span className="text-emerald-700">
                    {formatMoney(sale.totals.grossProfit, currencySymbol)}
                  </span>
                </DetailRow>

                {Number(sale.returnTotals.revenue) > 0 ? (
                  <>
                    <DetailRow label="المُرتجَع (إيرادات)">
                      <span className="text-rose-700">
                        −{formatMoney(sale.returnTotals.revenue, currencySymbol)}
                      </span>
                    </DetailRow>
                    <DetailRow label="المُرتجَع (تكلفة)">
                      <span className="text-rose-700">
                        −{formatMoney(sale.returnTotals.cogs, currencySymbol)}
                      </span>
                    </DetailRow>
                    <DetailRow label="صافي الإيرادات">
                      {formatMoney(
                        (Number(sale.totals.revenue) - Number(sale.returnTotals.revenue)).toFixed(2),
                        currencySymbol,
                      )}
                    </DetailRow>
                    <DetailRow label="الربح الصافي">
                      {formatMoney(
                        (Number(sale.totals.grossProfit) - Number(sale.returnTotals.grossProfit)).toFixed(2),
                        currencySymbol,
                      )}
                    </DetailRow>
                  </>
                ) : null}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>التفاصيل</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <dl className="divide-y divide-slate-100">
                <DetailRow label="تاريخ البيع">{formatDate(sale.saleDate)}</DetailRow>
                <DetailRow label="تاريخ التسجيل">{formatDateTime(sale.createdAt)}</DetailRow>
                <DetailRow label="الدفع">نقداً</DetailRow>
                <DetailRow label="الوحدات">{formatNumber(sale.totalUnits)}</DetailRow>
              </dl>

              {sale.notes ? (
                <div className="mt-3 rounded-lg bg-slate-50 px-3.5 py-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">ملاحظة</p>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{sale.notes}</p>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>

      {sale.returns.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>مرتجعات على هذه العملية</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            <ul className="divide-y divide-slate-100">
              {sale.returns.map((row) => (
                <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800">
                      {formatDate(row.returnDate)} · {formatNumber(row.totalUnits)} وحدة
                    </p>
                    <p className="mt-0.5 text-sm text-slate-600">{row.reason}</p>
                  </div>
                  <div className="text-end">
                    <p className="text-sm font-medium tabular text-rose-700">
                      −{formatMoney(row.totalAmount, currencySymbol)}
                    </p>
                    <p className="text-xs tabular text-slate-500">
                      التكلفة {formatMoney(row.cogsAmount, currencySymbol)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {saleQuery.isFetching ? <Skeleton className="h-1 w-full" /> : null}

      <ReturnDialog
        open={returnOpen}
        sale={sale}
        onClose={() => setReturnOpen(false)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ['admin', 'sales'] });
          void queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
          void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
          void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
          setReturnOpen(false);
        }}
      />
    </div>
  );
}

/**
 * Record a return.
 *
 * Quantities only — no price and no cost. Both are taken from the original sale lines
 * by the server, so a return cannot invent a refund figure. The dialog lists what was
 * sold and lets the owner pick how many of each came back.
 */
function ReturnDialog({
  open,
  sale,
  onClose,
  onSaved,
}: {
  open: boolean;
  sale: SaleDetail;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { currencySymbol } = useSettings();
  const [returnDate, setReturnDate] = React.useState(todayInputValue());
  const [reason, setReason] = React.useState('');
  const [quantities, setQuantities] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setReturnDate(todayInputValue());
      setReason('');
      setQuantities({});
      setError(null);
    }
  }, [open]);

  const selected = sale.items
    .map((item) => ({ item, quantity: Number(quantities[item.id] ?? '0') }))
    .filter((row) => row.quantity > 0);

  const estimatedRefund = selected.reduce(
    (total, row) => total + row.quantity * Number(row.item.unitPrice),
    0,
  );

  const mutation = useMutation({
    mutationFn: () =>
      adminApi.sales.createReturn(sale.id, {
        returnDate: dateInputToInstant(returnDate, 'end'),
        reason: reason.trim(),
        items: selected.map((row) => ({
          productId: row.item.productId,
          quantity: row.quantity,
        })),
      }),
    onSuccess: () => {
      toast.success('تم تسجيل المرتجع — ارتفع المخزون');
      onSaved();
    },
    onError: (caught) => {
      setError(caught instanceof ApiError ? caught.message : 'تعذّر تسجيل المرتجع.');
    },
  });

  return (
    <Dialog open={open} onOpenChange={(next) => (!next && !mutation.isPending ? onClose() : undefined)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>تسجيل مرتجع</DialogTitle>
          <DialogDescription>
            أدخل كمية كل بند أعادها الزبون. يُؤخذ المبلغ المُعاد والتكلفة المعاكسة من البيع
            الأصلي، لتتطابق الأرقام تماماً.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <TableScroll>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>المنتج</TableHeaderCell>
                  <TableHeaderCell numeric>المُباع</TableHeaderCell>
                  <TableHeaderCell numeric className="w-28">
                    العائد
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {sale.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <p className="text-sm font-medium text-slate-900">{item.productName}</p>
                      <p className="text-xs text-slate-500">
                        {formatMoney(item.unitPrice, currencySymbol)} للوحدة
                      </p>
                    </TableCell>
                    <TableCell numeric>
                      <span className="text-sm tabular text-slate-700">{item.quantity}</span>
                    </TableCell>
                    <TableCell numeric>
                      <Input
                        inputMode="numeric"
                        value={quantities[item.id] ?? ''}
                        placeholder="0"
                        aria-label={`الكمية العائدة لـ ${item.productName}`}
                        onChange={(event) => {
                          const raw = event.target.value.replace(/[^\d]/g, '');
                          const capped = Math.min(Number(raw || '0'), item.quantity);
                          setQuantities((current) => ({
                            ...current,
                            [item.id]: raw === '' ? '' : String(capped),
                          }));
                        }}
                        className="ms-auto w-20 text-end"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableScroll>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="تاريخ الإرجاع" htmlFor="return-date">
              <Input
                id="return-date"
                type="date"
                value={returnDate}
                max={todayInputValue()}
                onChange={(event) => setReturnDate(event.target.value)}
              />
            </Field>

            <Field
              label="السبب"
              htmlFor="return-reason"
              required
              hint="مطلوب — وهو ما يجعل السجل مفهوماً لاحقاً."
            >
              <Input
                id="return-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="مقاس خاطئ، عيب مصنعي، غيّر الزبون رأيه…"
                hasError={Boolean(error)}
              />
            </Field>
          </div>

          {selected.length > 0 ? (
            <p className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
              إعادة مبلغ{' '}
              <span className="font-medium tabular">{formatMoney(estimatedRefund, currencySymbol)}</span>{' '}
              وإرجاع {selected.reduce((total, row) => total + row.quantity, 0)} وحدة إلى المخزون.
            </p>
          ) : null}

          {error ? <Alert tone="error">{error}</Alert> : null}
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            إلغاء
          </Button>
          <Button
            isLoading={mutation.isPending}
            disabled={selected.length === 0 || reason.trim().length < 3}
            onClick={() => {
              setError(null);
              mutation.mutate();
            }}
          >
            تسجيل المرتجع
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
