'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, Search, ShoppingCart, Trash2, TriangleAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/admin/screen';
import { useSettings } from '@/components/settings-provider';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, EmptyState } from '@/components/ui/feedback';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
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
import { todayInputValue, dateInputToInstant } from '@/lib/format';
import { formatMoney, formatNumber } from '@/lib/format';
import type { ProductOption } from '@/types/api';

/**
 * Record a sale.
 *
 * ## Designed for speed, in this order
 *
 * The owner may do this twenty times a day with a customer waiting, so the screen is
 * built around the shortest possible path from "which product" to "saved":
 *
 *   1. **Search, then add.** The product box takes a name, a code or a brand and
 *      lists matches with their stock on hand, so the owner can confirm availability
 *      without leaving the screen.
 *   2. **Quantities and prices are editable in place.** The price defaults to the
 *      catalogue price and can be overridden — a negotiated price is normal in a shop
 *      — while the cost and the totals stay the server's job.
 *   3. **The stock check happens as you type.** A line that exceeds what is on the
 *      shelf is marked before the save, so the refusal is a warning rather than a
 *      surprise.
 *   4. **One button.** The whole document is submitted in a single request.
 *
 * ## What the browser deliberately does not decide
 *
 * The line totals and the sale total shown here are **display only**. The request sends
 * quantity and price, and the API computes the totals, the cost of goods sold and the
 * stock movements inside one transaction. Those figures appear again on the saved sale,
 * read back from the database. If the two ever disagreed, the database wins — which is
 * why the pre-save total is labelled as an estimate.
 */
interface SaleLine {
  /** Client-side identity, so two lines of the same product could be told apart. */
  key: string;
  productId: string;
  name: string;
  sku: string | null;
  unit: string;
  /** Stock on hand when the line was added — used to warn, not to decide. */
  stockOnHand: number;
  quantity: string;
  unitPrice: string;
}

export default function NewSalePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { currencySymbol } = useSettings();

  const [productSearch, setProductSearch] = React.useState('');
  const [lines, setLines] = React.useState<SaleLine[]>([]);
  const [saleDate, setSaleDate] = React.useState(todayInputValue());
  const [notes, setNotes] = React.useState('');
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const productsQuery = useQuery({
    queryKey: ['admin', 'products', 'options', productSearch],
    queryFn: () => adminApi.products.options(productSearch || undefined),
    // Keep the previous results on screen while the next search resolves, so the list
    // does not blink between keystrokes.
    placeholderData: (previous) => previous,
  });

  function addLine(product: ProductOption) {
    // The same product twice in one document is refused by the API, so the quantity is
    // incremented on the existing line instead. That is also what the owner means.
    const existing = lines.find((line) => line.productId === product.id);

    if (existing) {
      setLines((current) =>
        current.map((line) =>
          line.productId === product.id
            ? { ...line, quantity: String(Number(line.quantity || '0') + 1) }
            : line,
        ),
      );
      return;
    }

    setLines((current) => [
      ...current,
      {
        key: `${product.id}-${Date.now()}`,
        productId: product.id,
        name: product.name,
        sku: product.sku,
        unit: product.unit,
        stockOnHand: product.stockQuantity,
        quantity: '1',
        unitPrice: product.sellingPrice,
      },
    ]);

    setProductSearch('');
  }

  function updateLine(key: string, patch: Partial<SaleLine>) {
    setLines((current) =>
      current.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );
  }

  function removeLine(key: string) {
    setLines((current) => current.filter((line) => line.key !== key));
  }

  // Display-only arithmetic. The server computes and stores the authoritative figures.
  const estimatedLines = lines.map((line) => {
    const quantity = Number(line.quantity) || 0;
    const unitPrice = Number(line.unitPrice) || 0;
    return { ...line, quantity, unitPrice, total: quantity * unitPrice };
  });

  const estimatedTotal = estimatedLines.reduce((sum, line) => sum + line.total, 0);

  const invalidLines = estimatedLines.filter(
    (line) => line.quantity <= 0 || line.quantity > line.stockOnHand,
  );

  const canSubmit =
    lines.length > 0 &&
    invalidLines.length === 0 &&
    estimatedLines.every((line) => line.unitPrice > 0);

  const saleMutation = useMutation({
    mutationFn: () =>
      adminApi.sales.create({
        // The picked day becomes an instant at *this* moment in the owner's timezone —
        // the API works in instants and never guesses a calendar.
        saleDate: dateInputToInstant(saleDate, 'end'),
        notes: notes.trim() || undefined,
        items: estimatedLines.map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
          unitPrice: line.unitPrice.toFixed(2),
        })),
      }),
    onSuccess: (result) => {
      toast.success(`تم تسجيل عملية البيع — ${formatMoney(result.sale.totalAmount, currencySymbol)}`);

      void queryClient.invalidateQueries({ queryKey: ['admin', 'sales'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });

      // Straight to the saved sale, where the real figures are read back from the
      // database — the owner sees what was actually recorded, not what was estimated.
      router.push(`/admin/sales/${result.sale.id}`);
    },
    onError: (error) => {
      setSubmitError(
        error instanceof ApiError
          ? error.message
          : 'تعذّر تسجيل عملية البيع. لم يتغيّر شيء.',
      );
    },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="تسجيل عملية بيع"
        description="أضف ما يأخذه الزبون. يُفحص المخزون وينخفض عند الحفظ."
        actions={
          <Button variant="secondary" onClick={() => router.push('/admin/sales')}>
            إلغاء
          </Button>
        }
      />

      {submitError ? <Alert tone="error">{submitError}</Alert> : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        {/* ── Product picker ─────────────────────────────────────────────── */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>إضافة منتجات</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={productSearch}
                onChange={(event) => setProductSearch(event.target.value)}
                placeholder="ابحث بالاسم أو الرمز أو العلامة…"
                aria-label="ابحث عن منتجات لإضافتها"
                autoFocus
                className="h-11 w-full rounded-lg border border-slate-300 bg-white ps-9 pe-3 text-base text-slate-900 shadow-sm placeholder:text-slate-400 hover:border-slate-400 focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20 sm:h-10 sm:text-sm"
              />
            </div>

            {productsQuery.isPending ? (
              <p className="px-1 py-6 text-center text-sm text-slate-500">جارٍ تحميل المنتجات…</p>
            ) : (productsQuery.data?.length ?? 0) === 0 ? (
              <p className="px-1 py-6 text-center text-sm text-slate-500">
                لا منتجات مطابقة. جرّب كلمة أخرى.
              </p>
            ) : (
              <ul className="max-h-[26rem] divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                {productsQuery.data?.map((product) => {
                  const alreadyAdded = lines.some((line) => line.productId === product.id);
                  const outOfStock = product.stockQuantity <= 0;

                  return (
                    <li key={product.id}>
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => addLine(product)}
                        className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-start transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-800">
                            {product.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {product.sku ?? 'بدون رمز'}
                            {alreadyAdded ? ' · مُضاف مسبقاً' : ''}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <div className="text-end">
                            <p className="text-sm font-medium tabular text-slate-900">
                              {formatMoney(product.sellingPrice, currencySymbol)}
                            </p>
                            <p
                              className={
                                outOfStock
                                  ? 'text-xs font-medium text-rose-600'
                                  : 'text-xs text-slate-500'
                              }
                            >
                              {outOfStock
                                ? 'نفد من المخزون'
                                : `${formatNumber(product.stockQuantity)} ${product.unit}`}
                            </p>
                          </div>
                          <Plus className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <p className="text-xs leading-relaxed text-slate-500">
              تُعرض أول 25 نتيجة فقط. تابع الكتابة لتضييق النتائج.
            </p>
          </CardContent>
        </Card>

        {/* ── The sale ───────────────────────────────────────────────────── */}
        <div className="space-y-5 lg:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle>
                <span className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  بنود البيع
                  {lines.length > 0 ? (
                    <span className="text-sm font-normal text-slate-500">
                      ({lines.length})
                    </span>
                  ) : null}
                </span>
              </CardTitle>
            </CardHeader>

            {lines.length === 0 ? (
              <EmptyState
                title="لم تُضف أي منتج بعد"
                description="ابحث على الجانب واختر ما يأخذه الزبون."
                className="py-10"
              />
            ) : (
              <TableScroll>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>المنتج</TableHeaderCell>
                      <TableHeaderCell numeric className="w-24">
                        الكمية
                      </TableHeaderCell>
                      <TableHeaderCell numeric className="w-28">
                        السعر
                      </TableHeaderCell>
                      <TableHeaderCell numeric className="hidden sm:table-cell w-24">
                        الإجمالي
                      </TableHeaderCell>
                      <TableHeaderCell className="w-10">
                        <span className="sr-only">إزالة</span>
                      </TableHeaderCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {estimatedLines.map((line) => {
                      const exceedsStock = line.quantity > line.stockOnHand;
                      const invalidQuantity = line.quantity <= 0;

                      return (
                        <TableRow key={line.key}>
                          <TableCell>
                            <p className="truncate text-sm font-medium text-slate-900">
                              {line.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {line.sku ? `${line.sku} · ` : ''}
                              <span className={exceedsStock ? 'font-medium text-rose-600' : ''}>
                                {formatNumber(line.stockOnHand)} {line.unit} في المخزون
                              </span>
                            </p>
                            {exceedsStock ? (
                              <p className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600">
                                <TriangleAlert className="h-3 w-3" aria-hidden="true" />
                                المتوفر {formatNumber(line.stockOnHand)} فقط
                              </p>
                            ) : null}
                          </TableCell>

                          <TableCell numeric>
                            <Input
                              inputMode="numeric"
                              value={line.quantity}
                              hasError={exceedsStock || invalidQuantity}
                              aria-label={`الكمية لـ ${line.name}`}
                              onChange={(event) =>
                                updateLine(line.key, {
                                  quantity: event.target.value.replace(/[^\d]/g, ''),
                                })
                              }
                              className="ms-auto w-20 text-end"
                            />
                          </TableCell>

                          <TableCell numeric>
                            <Input
                              inputMode="decimal"
                              value={line.unitPrice}
                              aria-label={`سعر الوحدة لـ ${line.name}`}
                              onChange={(event) =>
                                updateLine(line.key, { unitPrice: event.target.value })
                              }
                              className="ms-auto w-24 text-end"
                            />
                          </TableCell>

                          <TableCell numeric className="hidden sm:table-cell">
                            <span className="text-sm font-medium tabular text-slate-900">
                              {formatMoney(line.total, currencySymbol)}
                            </span>
                          </TableCell>

                          <TableCell>
                            <button
                              type="button"
                              onClick={() => removeLine(line.key)}
                              className="rounded p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                              aria-label={`إزالة ${line.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableScroll>
            )}

            {lines.length > 0 ? (
              <CardContent className="border-t border-slate-100">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-slate-600">
                    الإجمالي التقديري{' '}
                    <span className="text-xs text-slate-400">(يُعتمد عند الحفظ)</span>
                  </span>
                  <span className="text-2xl font-semibold tabular text-slate-900">
                    {formatMoney(estimatedTotal, currencySymbol)}
                  </span>
                </div>
              </CardContent>
            ) : null}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>التفاصيل</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="تاريخ البيع"
                  htmlFor="sale-date"
                  hint="اليوم افتراضياً. غيّره فقط لبيع بتاريخ سابق."
                >
                  <Input
                    id="sale-date"
                    type="date"
                    value={saleDate}
                    max={todayInputValue()}
                    onChange={(event) => setSaleDate(event.target.value)}
                  />
                </Field>
              </div>

              <Field
                label="ملاحظة"
                htmlFor="sale-notes"
                hint="اختياري. لمن كان البيع، أو أي شيء يستحق التذكّر."
              >
                <Textarea
                  id="sale-notes"
                  rows={2}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="بيع نقدي — كهربائي، عمل في موقع."
                />
              </Field>
            </CardContent>
          </Card>

          {invalidLines.length > 0 ? (
            <Alert tone="warning" title="راجع البنود المحدّدة">
              كمية تتجاوز المخزون، أو تساوي صفراً. لا يمكن حفظ البيع قبل تصحيح ذلك — وسيرفضه
              الخادم على أي حال.
            </Alert>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <Badge tone="neutral">بيع نقدي</Badge>
              <span>لا حساب للزبون. يُقبض المبلغ في المتجر.</span>
            </div>

            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => router.push('/admin/sales')}>
                إلغاء
              </Button>
              <Button
                isLoading={saleMutation.isPending}
                disabled={!canSubmit}
                onClick={() => {
                  setSubmitError(null);
                  saleMutation.mutate();
                }}
                icon={<Check className="h-4 w-4" />}
              >
                إتمام البيع
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
