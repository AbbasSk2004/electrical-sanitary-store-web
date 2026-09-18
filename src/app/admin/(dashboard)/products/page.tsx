'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MoreVertical, Package, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { toast } from 'sonner';

import { ConfirmDialog, useConfirmAction } from '@/components/admin/confirm-dialog';
import { ActiveBadge, StockStatusBadge } from '@/components/admin/data-display';
import {
  ListToolbar,
  LoadingRows,
  PageHeader,
  QueryError,
  SearchInput,
  TableEmptyState,
} from '@/components/admin/screen';
import { ProductImage } from '@/components/public/product-image';
import { useSettings } from '@/components/settings-provider';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { NativeSelect } from '@/components/ui/input';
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
import { formatMoney, formatNumber } from '@/lib/format';
import type { ProductListItem } from '@/types/api';

/**
 * Product list.
 *
 * ## Mobile strategy
 *
 * The table stays a table, but the columns that are genuinely secondary (category,
 * cost, status) are hidden below `md`. What remains on a phone is the product, its
 * stock and its price — the three things needed to decide whether to open it. Forcing
 * a six-column table onto a 375px screen would mean either a horizontal scroll for
 * every row or unreadably narrow cells.
 *
 * ## Delete versus deactivate
 *
 * The menu offers both, and "Delete" is only enabled for products the API reports as
 * having no history (`hasTransactions`). A product that has been sold cannot be
 * deleted without corrupting the profit report, so the UI does not present an action
 * that would fail — and says why in the confirmation when it is offered.
 */
export default function ProductsPage() {
  const { currencySymbol } = useSettings();
  const queryClient = useQueryClient();

  const [search, setSearch] = React.useState('');
  const [categoryId, setCategoryId] = React.useState('');
  const [isActive, setIsActive] = React.useState('');
  const [stockStatus, setStockStatus] = React.useState('');
  const [page, setPage] = React.useState(1);

  const [pendingDelete, setPendingDelete] = React.useState<ProductListItem | null>(null);
  const confirm = useConfirmAction();

  const categoriesQuery = useQuery({
    queryKey: ['admin', 'categories', 'options'],
    queryFn: adminApi.categories.options,
    staleTime: 5 * 60_000,
  });

  const productsQuery = useQuery({
    queryKey: ['admin', 'products', { search, categoryId, isActive, stockStatus, page }],
    queryFn: () =>
      adminApi.products.list({
        search: search || undefined,
        categoryId: categoryId || undefined,
        isActive: isActive === '' ? undefined : isActive === 'true',
        stockStatus: stockStatus || undefined,
        page,
        pageSize: 10,
      }),
  });

  function invalidateProducts() {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
  }

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.products.remove(id),
    onSuccess: () => {
      toast.success('تم حذف المنتج');
      confirm.close();
      setPendingDelete(null);
      invalidateProducts();
    },
    onError: (error) => {
      // Shown inside the dialog: the reason is usually a business rule, and it
      // belongs next to the button that triggered it.
      confirm.setError(
        error instanceof ApiError ? error.message : 'تعذّر حذف المنتج.',
      );
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive: next }: { id: string; isActive: boolean }) =>
      adminApi.products.update(id, { isActive: next }),
    onSuccess: (_data, variables) => {
      toast.success(variables.isActive ? 'تم تفعيل المنتج' : 'تم تعطيل المنتج');
      invalidateProducts();
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : 'تعذّر تحديث المنتج.');
    },
  });

  const hasFilters = Boolean(search || categoryId || isActive || stockStatus);
  const products = productsQuery.data;

  return (
    <div className="space-y-5">
      <PageHeader
        title="المنتجات"
        description="كل ما تبيعه. يتغيّر المخزون عبر المشتريات والمبيعات والتسويات — لا عبر تعديل المنتج."
        actions={
          <Button asChild icon={<Plus className="h-4 w-4" />}>
            <Link href="/admin/products/new">إضافة منتج</Link>
          </Button>
        }
      />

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
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                setPage(1);
              }}
              aria-label="تصفية حسب التصنيف"
              className="sm:w-44"
            >
              <option value="">كل التصنيفات</option>
              {categoriesQuery.data?.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </NativeSelect>

            <NativeSelect
              value={stockStatus}
              onChange={(event) => {
                setStockStatus(event.target.value);
                setPage(1);
              }}
              aria-label="تصفية حسب المخزون"
              className="sm:w-40"
            >
              <option value="">كل حالات المخزون</option>
              <option value="in_stock">متوفر</option>
              <option value="low_stock">مخزون منخفض</option>
              <option value="out_of_stock">نفد من المخزون</option>
            </NativeSelect>

            <NativeSelect
              value={isActive}
              onChange={(event) => {
                setIsActive(event.target.value);
                setPage(1);
              }}
              aria-label="تصفية حسب الحالة"
              className="sm:w-36"
            >
              <option value="">كل الحالات</option>
              <option value="true">الفعالة فقط</option>
              <option value="false">غير الفعالة فقط</option>
            </NativeSelect>

            {hasFilters ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setCategoryId('');
                  setIsActive('');
                  setStockStatus('');
                  setPage(1);
                }}
              >
                مسح
              </Button>
            ) : null}
          </div>
        </ListToolbar>

        {productsQuery.isError ? (
          <div className="p-5">
            <QueryError error={productsQuery.error} onRetry={() => void productsQuery.refetch()} />
          </div>
        ) : (
          <TableScroll>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>المنتج</TableHeaderCell>
                  <TableHeaderCell className="hidden md:table-cell">التصنيف</TableHeaderCell>
                  <TableHeaderCell numeric>المخزون</TableHeaderCell>
                  <TableHeaderCell numeric className="hidden lg:table-cell">
                    التكلفة
                  </TableHeaderCell>
                  <TableHeaderCell numeric>السعر</TableHeaderCell>
                  <TableHeaderCell className="hidden md:table-cell">الحالة</TableHeaderCell>
                  <TableHeaderCell className="w-12">
                    <span className="sr-only">إجراءات</span>
                  </TableHeaderCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {productsQuery.isPending ? (
                  <LoadingRows rows={8} columns={7} />
                ) : (products?.items.length ?? 0) === 0 ? (
                  <TableEmptyState
                    colSpan={7}
                    title={hasFilters ? 'لا منتجات مطابقة' : 'لا منتجات بعد'}
                    description={
                      hasFilters
                        ? 'جرّب بحثاً آخر أو امسح عوامل التصفية.'
                        : 'أضف أول منتج لتبدأ بناء الكتالوج.'
                    }
                    action={
                      hasFilters ? (
                        <Button variant="secondary" size="sm" onClick={() => setSearch('')}>
                          مسح البحث
                        </Button>
                      ) : (
                        <Button asChild size="sm" icon={<Plus className="h-4 w-4" />}>
                          <Link href="/admin/products/new">إضافة منتج</Link>
                        </Button>
                      )
                    }
                  />
                ) : (
                  products?.items.map((product) => (
                    <TableRow key={product.id} interactive>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border border-slate-200">
                            <ProductImage
                              src={product.primaryImageUrl}
                              alt=""
                              sizes="40px"
                              fit="contain"
                            />
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/products/${product.id}`}
                              className="block truncate text-sm font-medium text-slate-900 hover:text-brand-700"
                            >
                              {product.name}
                            </Link>
                            <p className="truncate text-xs text-slate-500">
                              {product.sku ?? 'بدون رمز'}
                              {product.brand ? ` · ${product.brand}` : ''}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="hidden md:table-cell">
                        <span className="text-sm text-slate-600">
                          {product.category?.name ?? '—'}
                        </span>
                      </TableCell>

                      <TableCell numeric>
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-sm font-medium tabular text-slate-900">
                            {formatNumber(product.stockQuantity)}
                          </span>
                          <StockStatusBadge
                            status={product.stockStatus}
                            quantity={product.stockQuantity}
                          />
                        </div>
                      </TableCell>

                      <TableCell numeric className="hidden lg:table-cell">
                        <span className="text-sm text-slate-500">
                          {formatMoney(product.costPrice, currencySymbol, { decimals: 2 })}
                        </span>
                      </TableCell>

                      <TableCell numeric>
                        <span className="text-sm font-medium text-slate-900">
                          {formatMoney(product.sellingPrice, currencySymbol)}
                        </span>
                      </TableCell>

                      <TableCell className="hidden md:table-cell">
                        <div className="flex flex-wrap gap-1">
                          <ActiveBadge isActive={product.isActive} />
                          {product.hasTransactions ? null : (
                            <span
                              className="text-[11px] text-slate-400"
                              title="لا تشير أي عملية شراء أو بيع إلى هذا المنتج، لذا يمكن حذفه"
                            >
                              غير مستخدم
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`إجراءات ${product.name}`}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem asChild>
                              <Link href={`/admin/products/${product.id}`}>
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                                تعديل
                              </Link>
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              onSelect={() =>
                                toggleActiveMutation.mutate({
                                  id: product.id,
                                  isActive: !product.isActive,
                                })
                              }
                            >
                              <Power className="h-4 w-4" aria-hidden="true" />
                              {product.isActive ? 'تعطيل' : 'تفعيل'}
                            </DropdownMenuItem>

                            <DropdownMenuSeparator />

                            <DropdownMenuItem
                              destructive
                              disabled={product.hasTransactions}
                              onSelect={() => {
                                setPendingDelete(product);
                                confirm.request();
                              }}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                              {product.hasTransactions ? 'حذف (له سجل)' : 'حذف'}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableScroll>
        )}

        {products ? (
          <Pagination
            meta={products.meta}
            onPageChange={setPage}
            isFetching={productsQuery.isFetching}
          />
        ) : null}
      </Card>

      <div className="flex items-start gap-2 text-xs text-slate-500">
        <Package className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <p>
          تعديل المنتج لا يغيّر مخزونه أبداً. لتصحيح كمية، استخدم{' '}
          <Link href="/admin/inventory/adjustments" className="font-medium text-brand-700 hover:underline">
            تسوية مخزون
          </Link>
          .
        </p>
      </div>

      <ConfirmDialog
        open={confirm.open}
        onOpenChange={(open) => {
          if (!open) {
            confirm.close();
            setPendingDelete(null);
          }
        }}
        title={pendingDelete ? `حذف «${pendingDelete.name}»؟` : 'حذف المنتج؟'}
        description={
          <>
            يؤدي هذا إلى حذف المنتج وسجلّ مخزونه نهائياً. لا توجد له مشتريات ولا مبيعات،
            ولهذا يُسمح بالحذف.
            <br />
            <br />
            إن كان قد يعود إلى المتجر، عطّله بدلاً من حذفه — يختفي من واجهة المتجر ويحتفظ
            بسجله.
          </>
        }
        confirmLabel="حذف المنتج"
        isPending={deleteMutation.isPending}
        error={confirm.error}
        onConfirm={() => {
          if (pendingDelete) {
            deleteMutation.mutate(pendingDelete.id);
          }
        }}
      />
    </div>
  );
}
