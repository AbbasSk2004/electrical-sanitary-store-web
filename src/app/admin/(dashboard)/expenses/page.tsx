'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MoreVertical, Pencil, Plus, Receipt, Trash2 } from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';

import { ConfirmDialog, useConfirmAction } from '@/components/admin/confirm-dialog';
import {
  LoadingRows,
  PageHeader,
  QueryError,
  SearchInput,
  TableEmptyState,
} from '@/components/admin/screen';
import { useSettings } from '@/components/settings-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Alert, Skeleton } from '@/components/ui/feedback';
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
import { resolvePreset } from '@/lib/dates';
import {
  dateInputToInstant,
  formatDate,
  formatMoney,
  formatNumber,
  todayInputValue,
} from '@/lib/format';
import type { Expense } from '@/types/api';

/**
 * Expenses.
 *
 * The simplest module in the system — a category, an amount, a description and a date —
 * and the one the profit report subtracts. Unlike purchases and sales, an expense **can**
 * be corrected or deleted: it has no effect on stock and no document was derived from it,
 * so a typo'd rent payment is a typo rather than a financial event.
 */
export default function ExpensesPage() {
  const { currencySymbol } = useSettings();
  const queryClient = useQueryClient();

  const [search, setSearch] = React.useState('');
  const [categoryId, setCategoryId] = React.useState('');
  const [from, setFrom] = React.useState(resolvePreset('this_month').from.slice(0, 10));
  const [to, setTo] = React.useState(new Date().toISOString().slice(0, 10));
  const [page, setPage] = React.useState(1);

  const [editing, setEditing] = React.useState<Expense | null>(null);
  const [isCreating, setIsCreating] = React.useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState<Expense | null>(null);
  const confirm = useConfirmAction();

  const range = {
    from: dateInputToInstant(from, 'start'),
    to: dateInputToInstant(to, 'end'),
  };

  const categoriesQuery = useQuery({
    queryKey: ['admin', 'expenses', 'categories'],
    queryFn: adminApi.expenses.categories,
    staleTime: 5 * 60_000,
  });

  const expensesQuery = useQuery({
    queryKey: ['admin', 'expenses', { search, categoryId, from, to, page }],
    queryFn: () =>
      adminApi.expenses.list({
        search: search || undefined,
        expenseCategoryId: categoryId || undefined,
        ...range,
        page,
        pageSize: 10,
      }),
  });

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'expenses'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  }

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.expenses.remove(id),
    onSuccess: () => {
      toast.success('تم حذف المصروف');
      confirm.close();
      setPendingDelete(null);
      refresh();
    },
    onError: (error) => {
      confirm.setError(error instanceof ApiError ? error.message : 'تعذّر حذف المصروف.');
    },
  });

  const expenses = expensesQuery.data;
  const pageTotal = expenses?.items.reduce((total, row) => total + Number(row.amount), 0) ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="المصاريف"
        description="تكاليف التشغيل — الإيجار، الفواتير، النقل. تُخصَم من الربح الإجمالي للحصول على الربح الصافي."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => setCategoryDialogOpen(true)}
              icon={<Receipt className="h-4 w-4" />}
            >
              التصنيفات
            </Button>
            <Button
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditing(null);
                setIsCreating(true);
              }}
            >
              إضافة مصروف
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-wrap items-end gap-2 border-b border-slate-100 px-5 py-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="ابحث في الوصف…"
            className="w-full sm:max-w-xs"
          />

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
            التصنيف
            <NativeSelect
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                setPage(1);
              }}
              className="w-44"
            >
              <option value="">كل التصنيفات</option>
              {categoriesQuery.data?.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </NativeSelect>
          </label>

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

        {expensesQuery.isError ? (
          <div className="p-5">
            <QueryError error={expensesQuery.error} onRetry={() => void expensesQuery.refetch()} />
          </div>
        ) : (
          <TableScroll>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>التاريخ</TableHeaderCell>
                  <TableHeaderCell>الوصف</TableHeaderCell>
                  <TableHeaderCell className="hidden md:table-cell">التصنيف</TableHeaderCell>
                  <TableHeaderCell numeric>المبلغ</TableHeaderCell>
                  <TableHeaderCell className="w-12">
                    <span className="sr-only">إجراءات</span>
                  </TableHeaderCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {expensesQuery.isPending ? (
                  <LoadingRows rows={8} columns={5} />
                ) : (expenses?.items.length ?? 0) === 0 ? (
                  <TableEmptyState
                    colSpan={5}
                    title="لا مصاريف في هذه الفترة"
                    description="وسّع نطاق التاريخ، أو سجّل أول مصروف."
                    action={
                      <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setIsCreating(true)}>
                        إضافة مصروف
                      </Button>
                    }
                  />
                ) : (
                  expenses?.items.map((expense) => (
                    <TableRow key={expense.id} interactive>
                      <TableCell>
                        <span className="text-sm text-slate-700">
                          {formatDate(expense.expenseDate)}
                        </span>
                      </TableCell>

                      <TableCell>
                        <span className="block max-w-[28rem] truncate text-sm font-medium text-slate-900">
                          {expense.description}
                        </span>
                      </TableCell>

                      <TableCell className="hidden md:table-cell">
                        <span className="text-sm text-slate-600">
                          {expense.expenseCategory?.name ?? '—'}
                        </span>
                      </TableCell>

                      <TableCell numeric>
                        <span className="text-sm font-medium tabular text-slate-900">
                          {formatMoney(expense.amount, currencySymbol)}
                        </span>
                      </TableCell>

                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`إجراءات ${expense.description}`}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem onSelect={() => setEditing(expense)}>
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                              تعديل
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              destructive
                              onSelect={() => {
                                setPendingDelete(expense);
                                confirm.request();
                              }}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                              حذف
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

        {expenses && expenses.items.length > 0 ? (
          <CardContent className="flex items-center justify-between border-t border-slate-100 py-3">
            <span className="text-xs text-slate-500">
              إجمالي هذه الصفحة ({formatNumber(expenses.items.length)} من{' '}
              {formatNumber(expenses.meta.total)})
            </span>
            <span className="text-sm font-semibold tabular text-slate-900">
              {formatMoney(pageTotal.toFixed(2), currencySymbol)}
            </span>
          </CardContent>
        ) : null}

        {expenses ? (
          <Pagination meta={expenses.meta} onPageChange={setPage} isFetching={expensesQuery.isFetching} />
        ) : null}
      </Card>

      <ExpenseDialog
        open={isCreating || editing !== null}
        expense={editing}
        categories={categoriesQuery.data ?? []}
        onClose={() => {
          setIsCreating(false);
          setEditing(null);
        }}
        onSaved={refresh}
      />

      <ExpenseCategoriesDialog
        open={categoryDialogOpen}
        onClose={() => setCategoryDialogOpen(false)}
        onChanged={refresh}
      />

      <ConfirmDialog
        open={confirm.open}
        onOpenChange={(open) => {
          if (!open) {
            confirm.close();
            setPendingDelete(null);
          }
        }}
        title={pendingDelete ? `حذف «${pendingDelete.description}»؟` : 'حذف المصروف؟'}
        description="يُزيل هذا المصروف من تقاريرك. على خلاف البيع أو الشراء، لا يؤثّر المصروف على المخزون، لذا حذفه آمن — لكن أرقام الربح للفترة ستتغيّر."
        confirmLabel="حذف المصروف"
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

function ExpenseDialog({
  open,
  expense,
  categories,
  onClose,
  onSaved,
}: {
  open: boolean;
  expense: Expense | null;
  categories: Array<{ id: string; name: string }>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { currencySymbol } = useSettings();
  const isEditing = Boolean(expense);

  const [categoryId, setCategoryId] = React.useState('');
  const [amount, setAmount] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [date, setDate] = React.useState(todayInputValue());
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});

  React.useEffect(() => {
    if (!open) {
      return;
    }
    setCategoryId(expense?.expenseCategory?.id ?? categories[0]?.id ?? '');
    setAmount(expense?.amount ?? '');
    setDescription(expense?.description ?? '');
    setDate(expense ? expense.expenseDate.slice(0, 10) : todayInputValue());
    setError(null);
    setFieldErrors({});
  }, [open, expense, categories]);

  const mutation = useMutation({
    mutationFn: () => {
      const body = {
        expenseCategoryId: categoryId,
        amount: amount.trim(),
        description: description.trim(),
        expenseDate: dateInputToInstant(date, 'end'),
      };

      return isEditing
        ? adminApi.expenses.update(expense!.id, body)
        : adminApi.expenses.create(body);
    },
    onSuccess: () => {
      toast.success(isEditing ? 'تم حفظ المصروف' : 'تم تسجيل المصروف');
      onSaved();
      onClose();
    },
    onError: (caught) => {
      if (caught instanceof ApiError && caught.fieldErrors) {
        setFieldErrors(caught.fieldErrors);
      }
      setError(caught instanceof ApiError ? caught.message : 'تعذّر حفظ المصروف.');
    },
  });

  return (
    <Dialog open={open} onOpenChange={(next) => (!next && !mutation.isPending ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'تعديل مصروف' : 'مصروف جديد'}</DialogTitle>
          <DialogDescription>
            كل المصاريف تُدفع نقداً. سجّل سببها وتاريخها.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            setError(null);
            setFieldErrors({});
            mutation.mutate();
          }}
          className="space-y-4"
          noValidate
        >
          {error ? <Alert tone="error">{error}</Alert> : null}

          <Field
            label="المبلغ"
            htmlFor="expense-amount"
            required
            error={fieldErrors.amount?.[0]}
            hint="ما دفعته."
          >
            <Input
              id="expense-amount"
              inputMode="decimal"
              prefix={currencySymbol}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              hasError={Boolean(fieldErrors.amount)}
              placeholder="450.00"
              autoFocus
            />
          </Field>

          <Field
            label="الوصف"
            htmlFor="expense-description"
            required
            error={fieldErrors.description?.[0]}
          >
            <Input
              id="expense-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              hasError={Boolean(fieldErrors.description)}
              placeholder="إيجار المتجر — الشهر الحالي"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="التصنيف"
              htmlFor="expense-category"
              required
              error={fieldErrors.expenseCategoryId?.[0]}
              hint="أدر التصنيفات من الزر أعلاه."
            >
              <NativeSelect
                id="expense-category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                hasError={Boolean(fieldErrors.expenseCategoryId)}
              >
                <option value="">اختر تصنيفاً</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>

            <Field label="التاريخ" htmlFor="expense-date" required error={fieldErrors.expenseDate?.[0]}>
              <Input
                id="expense-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </Field>
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose} disabled={mutation.isPending}>
              إلغاء
            </Button>
            <Button type="submit" isLoading={mutation.isPending}>
              {isEditing ? 'حفظ التعديلات' : 'تسجيل المصروف'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Create and delete expense categories. Deleting is allowed only while unused. */
function ExpenseCategoriesDialog({
  open,
  onClose,
  onChanged,
}: {
  open: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const queryClient = useQueryClient();
  const [newName, setNewName] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['admin', 'expenses', 'categories'],
    queryFn: adminApi.expenses.categories,
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: () => adminApi.expenses.createCategory({ name: newName.trim() }),
    onSuccess: () => {
      toast.success('تمت إضافة التصنيف');
      setNewName('');
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'expenses', 'categories'] });
      onChanged();
    },
    onError: (caught) => {
      setError(caught instanceof ApiError ? caught.message : 'تعذّر إضافة التصنيف.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.expenses.removeCategory(id),
    onSuccess: () => {
      toast.success('تم حذف التصنيف');
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'expenses', 'categories'] });
      onChanged();
    },
    onError: (caught) => {
      setError(caught instanceof ApiError ? caught.message : 'تعذّر حذف التصنيف.');
    },
  });

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تصنيفات المصاريف</DialogTitle>
          <DialogDescription>
            الإيجار، الكهرباء، النقل — هذه تجمّع مصاريفك في التقرير.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error ? <Alert tone="error">{error}</Alert> : null}

          <div className="flex gap-2">
            <Input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="اسم تصنيف جديد"
              aria-label="اسم تصنيف جديد"
              onKeyDown={(event) => {
                if (event.key === 'Enter' && newName.trim().length >= 2) {
                  event.preventDefault();
                  createMutation.mutate();
                }
              }}
            />
            <Button
              className="shrink-0"
              disabled={newName.trim().length < 2}
              isLoading={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              إضافة
            </Button>
          </div>

          {categoriesQuery.isPending ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-9 w-full" />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {categoriesQuery.data?.map((category) => (
                <li
                  key={category.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-slate-800">{category.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatNumber(category.expenseCount)}{' '}
                      {category.expenseCount === 1 ? 'مصروف' : 'مصاريف'}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={category.expenseCount > 0 || deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(category.id)}
                    className="rounded p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={`حذف ${category.name}`}
                    title={
                      category.expenseCount > 0
                        ? 'هذا التصنيف مستخدم ولا يمكن حذفه'
                        : 'حذف التصنيف'
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <DialogFooter>
            <Button variant="secondary" onClick={onClose}>
              تم
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
