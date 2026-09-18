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
import { Alert } from '@/components/ui/feedback';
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
import {
  dateInputToInstant,
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  todayInputValue,
} from '@/lib/format';
import type { PurchaseDetail } from '@/types/api';

/**
 * A saved purchase.
 *
 * As with a sale, the document is append-only: there is no edit and no delete. A
 * purchase is a cash payment that already happened, and rewriting it would silently
 * change the weighted average cost of everything bought afterwards. A mistake is
 * corrected by returning goods, which leaves both documents visible.
 */
export default function PurchaseDetailPage() {
  const params = useParams<{ id: string }>();
  const purchaseId = params.id;
  const { currencySymbol } = useSettings();
  const queryClient = useQueryClient();

  const [returnOpen, setReturnOpen] = React.useState(false);

  const purchaseQuery = useQuery({
    queryKey: ['admin', 'purchases', purchaseId],
    queryFn: () => adminApi.purchases.get(purchaseId),
    enabled: Boolean(purchaseId),
  });

  const purchase = purchaseQuery.data;

  if (purchaseQuery.isPending) {
    return (
      <>
        <PageHeader title="عملية شراء" description="جارٍ التحميل…" />
        <Card>
          <LoadingBlock lines={6} />
        </Card>
      </>
    );
  }

  if (purchaseQuery.isError) {
    return (
      <>
        <PageHeader title="عملية شراء" />
        <QueryError error={purchaseQuery.error} onRetry={() => void purchaseQuery.refetch()} />
      </>
    );
  }

  if (!purchase) {
    return null;
  }

  const alreadyReturned = Number(purchase.returnedAmount);

  return (
    <div className="space-y-5">
      <PageHeader
        title={`عملية شراء ${formatDate(purchase.purchaseDate)}`}
        description={`${purchase.supplier?.name ?? 'مورّد غير معروف'} · سُجّلت ${formatDateTime(purchase.createdAt)} · ${formatNumber(purchase.totalUnits)} وحدة`}
        actions={
          <>
            <Button asChild variant="secondary" icon={<ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />}>
              <Link href="/admin/purchases">كل المشتريات</Link>
            </Button>
            <Button
              variant="secondary"
              icon={<RotateCcw className="h-4 w-4" />}
              onClick={() => setReturnOpen(true)}
            >
              إرجاع إلى المورّد
            </Button>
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
                  <TableHeaderCell numeric>تكلفة الوحدة</TableHeaderCell>
                  <TableHeaderCell numeric>إجمالي البند</TableHeaderCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {purchase.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Link
                        href={`/admin/products/${item.productId}`}
                        className="text-sm font-medium text-slate-900 hover:text-brand-700"
                      >
                        {item.productName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {item.productSku ?? 'بدون رمز'} · {item.productUnit}
                      </p>
                    </TableCell>

                    <TableCell numeric>
                      <span className="text-sm tabular text-slate-700">{item.quantity}</span>
                    </TableCell>

                    <TableCell numeric>
                      <span className="text-sm tabular text-slate-700">
                        {formatMoney(item.unitCost, currencySymbol, { decimals: 4 })}
                      </span>
                    </TableCell>

                    <TableCell numeric>
                      <span className="text-sm font-medium tabular text-slate-900">
                        {formatMoney(item.lineTotal, currencySymbol)}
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
              <CardTitle>الملخّص</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <dl className="divide-y divide-slate-100">
                <DetailRow label="إجمالي الشراء">
                  {formatMoney(purchase.totalAmount, currencySymbol)}
                </DetailRow>
                {alreadyReturned > 0 ? (
                  <DetailRow label="المُرتجَع">
                    <span className="text-rose-700">
                      −{formatMoney(purchase.returnedAmount, currencySymbol)}
                    </span>
                  </DetailRow>
                ) : null}
                <DetailRow label="الوحدات">{formatNumber(purchase.totalUnits)}</DetailRow>
                <DetailRow label="البنود">{formatNumber(purchase.lineCount)}</DetailRow>
                <DetailRow label="الدفع">نقداً</DetailRow>
              </dl>
            </CardContent>
          </Card>

          {purchase.notes ? (
            <Card>
              <CardHeader>
                <CardTitle>ملاحظة</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {purchase.notes}
                </p>
              </CardContent>
            </Card>
          ) : null}

          <Alert tone="info" hideIcon>
            التكلفة المسجّلة هنا تحدّد المتوسط المرجّح المستخدم في أرباح المبيعات اللاحقة.
            تغيير تكلفة المنتج لاحقاً لا يغيّر هذا المستند.
          </Alert>
        </div>
      </div>

      {purchase.returns.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>مرتجعات لهذا المورّد</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            <ul className="divide-y divide-slate-100">
              {purchase.returns.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800">
                      {formatDate(row.returnDate)} · {formatNumber(row.totalUnits)} وحدة
                    </p>
                    <p className="mt-0.5 text-sm text-slate-600">{row.reason}</p>
                  </div>
                  <p className="text-sm font-medium tabular text-rose-700">
                    −{formatMoney(row.totalAmount, currencySymbol)}
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <PurchaseReturnDialog
        open={returnOpen}
        purchase={purchase}
        onClose={() => setReturnOpen(false)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ['admin', 'purchases'] });
          void queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
          void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
          setReturnOpen(false);
        }}
      />
    </div>
  );
}

/**
 * Return goods to the supplier.
 *
 * Unit cost is not asked for: a return reverses what was actually paid on the purchase
 * line, so letting the caller supply a figure would let a return invent inventory value.
 */
function PurchaseReturnDialog({
  open,
  purchase,
  onClose,
  onSaved,
}: {
  open: boolean;
  purchase: PurchaseDetail;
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

  const selected = purchase.items
    .map((item) => ({ item, quantity: Number(quantities[item.id] ?? '0') }))
    .filter((row) => row.quantity > 0);

  const estimatedCredit = selected.reduce(
    (total, row) => total + row.quantity * Number(row.item.unitCost),
    0,
  );

  const mutation = useMutation({
    mutationFn: () =>
      adminApi.purchases.createReturn(purchase.id, {
        returnDate: dateInputToInstant(returnDate, 'end'),
        reason: reason.trim(),
        items: selected.map((row) => ({
          productId: row.item.productId,
          quantity: row.quantity,
        })),
      }),
    onSuccess: () => {
      toast.success('تم تسجيل الإرجاع — انخفض المخزون');
      onSaved();
    },
    onError: (caught) => {
      setError(caught instanceof ApiError ? caught.message : 'تعذّر تسجيل الإرجاع.');
    },
  });

  return (
    <Dialog open={open} onOpenChange={(next) => (!next && !mutation.isPending ? onClose() : undefined)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>إرجاع بضاعة إلى المورّد</DialogTitle>
          <DialogDescription>
            أدخل كمية كل بند العائدة. ينخفض المخزون بالتكلفة المدفوعة أصلاً.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <TableScroll>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>المنتج</TableHeaderCell>
                  <TableHeaderCell numeric>المشتَرى</TableHeaderCell>
                  <TableHeaderCell numeric className="w-28">
                    العائد
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {purchase.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <p className="text-sm font-medium text-slate-900">{item.productName}</p>
                      <p className="text-xs text-slate-500">
                        {formatMoney(item.unitCost, currencySymbol, { decimals: 4 })} للوحدة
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
            <Field label="تاريخ الإرجاع" htmlFor="purchase-return-date">
              <Input
                id="purchase-return-date"
                type="date"
                value={returnDate}
                max={todayInputValue()}
                onChange={(event) => setReturnDate(event.target.value)}
              />
            </Field>

            <Field label="السبب" htmlFor="purchase-return-reason" required>
              <Input
                id="purchase-return-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="موديل خاطئ، تالف، طلب زائد…"
                hasError={Boolean(error)}
              />
            </Field>
          </div>

          {selected.length > 0 ? (
            <p className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
              إرجاع بضاعة بقيمة{' '}
              <span className="font-medium tabular">
                {formatMoney(estimatedCredit, currencySymbol)}
              </span>{' '}
              إلى المورّد.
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
            تسجيل الإرجاع
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
