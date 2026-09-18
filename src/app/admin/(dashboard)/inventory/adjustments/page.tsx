'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck, Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';

import { MovementTypeBadge, SignedQuantity } from '@/components/admin/data-display';
import {
  LoadingRows,
  PageHeader,
  QueryError,
  TableEmptyState,
} from '@/components/admin/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert } from '@/components/ui/feedback';
import { Field } from '@/components/ui/field';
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
import { ApiError } from '@/lib/api/api';
import { formatDateTime, formatNumber, formatRelativeDate } from '@/lib/format';

/**
 * Stock adjustments and the movement ledger.
 *
 * ## The count model
 *
 * The owner enters **what they counted**, not a difference. That is how a stock count
 * actually happens — you look at the shelf and type the number — and it means the
 * adjustment is derived from two facts (system stock, counted stock) rather than from
 * arithmetic done in someone's head. Typing "-5" would silently mean different things
 * depending on what the system believed.
 *
 * ## Why the ledger is on the same screen
 *
 * A correction is only trustworthy if the owner can immediately see what it did. The
 * movement table below is the same data the reports reconcile against, so the
 * confirmation and the evidence are never more than a scroll apart.
 */
export default function InventoryAdjustmentsPage() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const preselectedProductId = searchParams.get('productId') ?? '';

  const [productSearch, setProductSearch] = React.useState('');
  const [selectedProductId, setSelectedProductId] = React.useState(preselectedProductId);
  const [countedQuantity, setCountedQuantity] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [formError, setFormError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});

  const [movementFilterProductId, setMovementFilterProductId] = React.useState('');
  const [movementType, setMovementType] = React.useState('');
  const [movementPage, setMovementPage] = React.useState(1);

  const productOptionsQuery = useQuery({
    queryKey: ['admin', 'products', 'options', productSearch, true],
    queryFn: () => adminApi.products.options(productSearch || undefined, true),
  });

  // The stock position of whatever is selected — so the owner sees the system figure
  // they are about to correct.
  const stockItemQuery = useQuery({
    queryKey: ['admin', 'inventory', selectedProductId],
    queryFn: () => adminApi.inventory.stockItem(selectedProductId),
    enabled: Boolean(selectedProductId),
  });

  const movementsQuery = useQuery({
    queryKey: [
      'admin',
      'inventory',
      'movements',
      { productId: movementFilterProductId, type: movementType, page: movementPage },
    ],
    queryFn: () =>
      adminApi.inventory.movements({
        productId: movementFilterProductId || undefined,
        type: movementType || undefined,
        page: movementPage,
        pageSize: 10,
      }),
  });

  const systemQuantity = stockItemQuery.data?.stockQuantity;
  const counted = countedQuantity.trim() === '' ? undefined : Number(countedQuantity);
  const difference = counted !== undefined && systemQuantity !== undefined ? counted - systemQuantity : undefined;

  const adjustMutation = useMutation({
    mutationFn: () =>
      adminApi.inventory.adjust({
        productId: selectedProductId,
        countedQuantity: counted as number,
        reason: reason.trim(),
      }),
    onSuccess: (result) => {
      toast.success(
        result.difference > 0
          ? `زاد المخزون بمقدار ${result.difference} — ${result.productName} الآن ${result.quantityAfter}`
          : `انخفض المخزون بمقدار ${Math.abs(result.difference)} — ${result.productName} الآن ${result.quantityAfter}`,
      );

      setCountedQuantity('');
      setReason('');
      setFormError(null);
      setFieldErrors({});

      void queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.fieldErrors) {
        setFieldErrors(error.fieldErrors);
      }
      setFormError(
        error instanceof ApiError ? error.message : 'تعذّر تسجيل التسوية.',
      );
    },
  });

  const movements = movementsQuery.data;

  return (
    <div className="space-y-5">
      <PageHeader
        title="تسويات المخزون"
        description="سجّل ما جردته على الرف. يحسب النظام الفرق ويحفظ السبب معه."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        {/* ── The count form ─────────────────────────────────────────────── */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>تسجيل جرد</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="المنتج"
              htmlFor="adjustment-product"
              required
              error={fieldErrors.productId?.[0]}
              hint="ابحث بالاسم أو الرمز أو العلامة."
            >
              <div className="space-y-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(event) => setProductSearch(event.target.value)}
                    placeholder="ابحث عن منتجات…"
                    aria-label="ابحث عن منتجات"
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white ps-9 pe-3 text-base text-slate-900 shadow-sm placeholder:text-slate-400 focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20 sm:h-10 sm:text-sm"
                  />
                </div>

                <NativeSelect
                  id="adjustment-product"
                  value={selectedProductId}
                  onChange={(event) => {
                    setSelectedProductId(event.target.value);
                    setFormError(null);
                  }}
                  hasError={Boolean(fieldErrors.productId)}
                >
                  <option value="">
                    {productOptionsQuery.isPending ? 'جارٍ التحميل…' : 'اختر منتجاً'}
                  </option>
                  {productOptionsQuery.data?.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                      {option.sku ? ` (${option.sku})` : ''} — {option.stockQuantity} في المخزون
                    </option>
                  ))}
                </NativeSelect>

                {productOptionsQuery.data?.length === 0 ? (
                  <p className="text-xs text-slate-500">لا منتجات مطابقة لبحثك.</p>
                ) : null}
              </div>
            </Field>

            {selectedProductId ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    رصيد النظام
                  </span>
                  <span className="text-lg font-semibold tabular text-slate-900">
                    {stockItemQuery.isPending ? '…' : (systemQuantity ?? '—')}
                    <span className="ms-1 text-xs font-normal text-slate-500">
                      {stockItemQuery.data?.unit}
                    </span>
                  </span>
                </div>
                {stockItemQuery.data ? (
                  <p className="mt-1 text-xs text-slate-500">
                    حد إعادة الطلب: {stockItemQuery.data.minimumStock} {stockItemQuery.data.unit}
                  </p>
                ) : null}
              </div>
            ) : null}

            <Field
              label="الكمية المجرودة"
              htmlFor="adjustment-counted"
              required
              error={fieldErrors.countedQuantity?.[0]}
              hint="ما هو موجود فعلياً على الرف. أدخل 0 إذا كان فارغاً."
              aside={
                difference !== undefined && difference !== 0 ? (
                  <span
                    className={
                      difference > 0 ? 'font-medium text-emerald-700' : 'font-medium text-rose-700'
                    }
                  >
                    {difference > 0 ? `+${difference}` : difference}
                  </span>
                ) : undefined
              }
            >
              <Input
                id="adjustment-counted"
                inputMode="numeric"
                value={countedQuantity}
                onChange={(event) => setCountedQuantity(event.target.value.replace(/[^\d]/g, ''))}
                placeholder="0"
                hasError={Boolean(fieldErrors.countedQuantity)}
              />
            </Field>

            <Field
              label="السبب"
              htmlFor="adjustment-reason"
              required
              error={fieldErrors.reason?.[0]}
              hint="لماذا يختلف الجرد. هذا ما يجعل السجل مفهوماً لاحقاً."
            >
              <Input
                id="adjustment-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="تالف، مفقود، تصحيح جرد…"
                hasError={Boolean(fieldErrors.reason)}
              />
            </Field>

            {difference === 0 ? (
              <Alert tone="info" hideIcon>
                الجرد مطابق لرصيد النظام، فلا يوجد ما يُسجَّل.
              </Alert>
            ) : null}

            {formError ? <Alert tone="error">{formError}</Alert> : null}

            <Button
              className="w-full"
              isLoading={adjustMutation.isPending}
              disabled={
                !selectedProductId ||
                counted === undefined ||
                !Number.isInteger(counted) ||
                reason.trim().length < 3 ||
                difference === 0
              }
              onClick={() => {
                setFormError(null);
                setFieldErrors({});
                adjustMutation.mutate();
              }}
              icon={<ClipboardCheck className="h-4 w-4" />}
            >
              تسجيل التسوية
            </Button>

            <p className="text-xs leading-relaxed text-slate-500">
              يُكتب التغيير في سجل الحركات مع الوقت والسبب، ليمكن تفسير أي فرق لاحقاً.
            </p>
          </CardContent>
        </Card>

        {/* ── The ledger ─────────────────────────────────────────────────── */}
        <Card className="lg:col-span-3">
          <CardHeader className="gap-3">
            <div>
              <CardTitle>سجل الحركات</CardTitle>
              <p className="mt-0.5 text-sm text-slate-500">
                كل تغيير في الكمية، الأحدث أولاً.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <NativeSelect
                value={movementFilterProductId}
                onChange={(event) => {
                  setMovementFilterProductId(event.target.value);
                  setMovementPage(1);
                }}
                aria-label="تصفية حسب المنتج"
                className="sm:w-56"
              >
                <option value="">كل المنتجات</option>
                {productOptionsQuery.data?.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </NativeSelect>

              <NativeSelect
                value={movementType}
                onChange={(event) => {
                  setMovementType(event.target.value);
                  setMovementPage(1);
                }}
                aria-label="تصفية حسب نوع الحركة"
                className="sm:w-48"
              >
                <option value="">كل الحركات</option>
                <option value="PURCHASE">المشتريات</option>
                <option value="SALE">المبيعات</option>
                <option value="SALE_RETURN">مرتجعات المبيعات</option>
                <option value="PURCHASE_RETURN">مرتجعات المشتريات</option>
                <option value="ADJUSTMENT_IN">تسويات بالزيادة</option>
                <option value="ADJUSTMENT_OUT">تسويات بالنقصان</option>
                <option value="OPENING_STOCK">رصيد افتتاحي</option>
              </NativeSelect>
            </div>
          </CardHeader>

          {movementsQuery.isError ? (
            <div className="p-5">
              <QueryError error={movementsQuery.error} onRetry={() => void movementsQuery.refetch()} />
            </div>
          ) : (
            <TableScroll>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>التاريخ</TableHeaderCell>
                    <TableHeaderCell>المنتج</TableHeaderCell>
                    <TableHeaderCell>الحركة</TableHeaderCell>
                    <TableHeaderCell numeric>التغيير</TableHeaderCell>
                    <TableHeaderCell numeric className="hidden lg:table-cell">
                      الرصيد
                    </TableHeaderCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {movementsQuery.isPending ? (
                    <LoadingRows rows={8} columns={5} />
                  ) : (movements?.items.length ?? 0) === 0 ? (
                    <TableEmptyState
                      colSpan={5}
                      title="لا حركات مسجّلة"
                      description="المشتريات والمبيعات والتسويات تظهر كلها هنا."
                    />
                  ) : (
                    movements?.items.map((movement) => (
                      <TableRow key={movement.id}>
                        <TableCell>
                          <span
                            className="text-sm text-slate-700"
                            title={formatDateTime(movement.createdAt)}
                          >
                            {formatRelativeDate(movement.createdAt)}
                          </span>
                          {movement.reason ? (
                            <p className="max-w-[18rem] truncate text-xs text-slate-500">
                              {movement.reason}
                            </p>
                          ) : null}
                        </TableCell>

                        <TableCell>
                          <span className="block max-w-[16rem] truncate text-sm text-slate-800">
                            {movement.product.name}
                          </span>
                          <span className="text-xs text-slate-500">
                            {movement.product.sku ?? 'بدون رمز'}
                          </span>
                        </TableCell>

                        <TableCell>
                          <MovementTypeBadge type={movement.type} />
                        </TableCell>

                        <TableCell numeric>
                          <SignedQuantity value={movement.quantity} />
                        </TableCell>

                        <TableCell numeric className="hidden lg:table-cell">
                          <span className="text-sm tabular text-slate-700">
                            {formatNumber(movement.quantityAfter)}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableScroll>
          )}

          {movements ? (
            <Pagination
              meta={movements.meta}
              onPageChange={setMovementPage}
              isFetching={movementsQuery.isFetching}
            />
          ) : null}
        </Card>
      </div>
    </div>
  );
}
