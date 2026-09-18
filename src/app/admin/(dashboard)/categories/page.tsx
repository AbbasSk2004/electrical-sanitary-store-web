'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MoreVertical, Pencil, Plus, Power, Tags, Trash2 } from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';

import { ConfirmDialog, useConfirmAction } from '@/components/admin/confirm-dialog';
import { ActiveBadge } from '@/components/admin/data-display';
import {
  ListToolbar,
  LoadingRows,
  PageHeader,
  QueryError,
  SearchInput,
  TableEmptyState,
} from '@/components/admin/screen';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Alert } from '@/components/ui/feedback';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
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
import { formatNumber } from '@/lib/format';
import type { Category } from '@/types/api';

/**
 * Categories.
 *
 * A small, self-contained resource: create and edit happen in a dialog rather than on
 * their own routes, because a category is four fields and navigating away to fill them
 * in costs more than it saves. Products keep their own routes because they are a
 * genuinely large form with images.
 *
 * "Delete" is offered only for an empty category. The API refuses to delete one that
 * still holds products — that would orphan them — so the UI disables the action rather
 * than letting the owner discover the rule by being rejected.
 */
export default function CategoriesPage() {
  const queryClient = useQueryClient();

  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [editing, setEditing] = React.useState<Category | null>(null);
  const [isCreating, setIsCreating] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState<Category | null>(null);
  const confirm = useConfirmAction();

  const categoriesQuery = useQuery({
    queryKey: ['admin', 'categories', { search, page }],
    queryFn: () => adminApi.categories.list({ search: search || undefined, page, pageSize: 10 }),
  });

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
  }

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.categories.remove(id),
    onSuccess: () => {
      toast.success('تم حذف التصنيف');
      confirm.close();
      setPendingDelete(null);
      refresh();
    },
    onError: (error) => {
      confirm.setError(
        error instanceof ApiError ? error.message : 'تعذّر حذف التصنيف.',
      );
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.categories.update(id, { isActive }),
    onSuccess: (_data, variables) => {
      toast.success(variables.isActive ? 'تم تفعيل التصنيف' : 'تم تعطيل التصنيف');
      refresh();
    },
    onError: () => toast.error('تعذّر تحديث التصنيف.'),
  });

  const categories = categoriesQuery.data;

  return (
    <div className="space-y-5">
      <PageHeader
        title="التصنيفات"
        description="كيف تُجمَّع المنتجات في واجهة المتجر وفي عوامل التصفية."
        actions={
          <Button
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditing(null);
              setIsCreating(true);
            }}
          >
            إضافة تصنيف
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
            placeholder="ابحث في التصنيفات…"
            className="max-w-sm"
          />
        </ListToolbar>

        {categoriesQuery.isError ? (
          <div className="p-5">
            <QueryError error={categoriesQuery.error} onRetry={() => void categoriesQuery.refetch()} />
          </div>
        ) : (
          <TableScroll>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>التصنيف</TableHeaderCell>
                  <TableHeaderCell className="hidden md:table-cell">الرابط المختصر</TableHeaderCell>
                  <TableHeaderCell numeric>المنتجات</TableHeaderCell>
                  <TableHeaderCell className="hidden sm:table-cell">الحالة</TableHeaderCell>
                  <TableHeaderCell className="w-12">
                    <span className="sr-only">إجراءات</span>
                  </TableHeaderCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {categoriesQuery.isPending ? (
                  <LoadingRows rows={6} columns={5} />
                ) : (categories?.items.length ?? 0) === 0 ? (
                  <TableEmptyState
                    colSpan={5}
                    title={search ? 'لا تصنيفات مطابقة' : 'لا تصنيفات بعد'}
                    description={
                      search
                        ? 'جرّب كلمة بحث أخرى.'
                        : 'التصنيفات تُبقي الكتالوج الكبير سهل التصفح للزبائن.'
                    }
                    action={
                      search ? undefined : (
                        <Button asChild size="sm" icon={<Plus className="h-4 w-4" />}>
                          <button type="button" onClick={() => setIsCreating(true)}>
                            إضافة تصنيف
                          </button>
                        </Button>
                      )
                    }
                  />
                ) : (
                  categories?.items.map((category) => (
                    <TableRow key={category.id} interactive>
                      <TableCell>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {category.name}
                          </p>
                          {category.description ? (
                            <p className="truncate text-xs text-slate-500">
                              {category.description}
                            </p>
                          ) : null}
                        </div>
                      </TableCell>

                      <TableCell className="hidden md:table-cell">
                        <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                          {category.slug}
                        </code>
                      </TableCell>

                      <TableCell numeric>
                        <span className="text-sm tabular text-slate-700">
                          {formatNumber(category.productCount)}
                        </span>
                      </TableCell>

                      <TableCell className="hidden sm:table-cell">
                        <ActiveBadge isActive={category.isActive} />
                      </TableCell>

                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`إجراءات ${category.name}`}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem onSelect={() => setEditing(category)}>
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                              تعديل
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() =>
                                toggleActiveMutation.mutate({
                                  id: category.id,
                                  isActive: !category.isActive,
                                })
                              }
                            >
                              <Power className="h-4 w-4" aria-hidden="true" />
                              {category.isActive ? 'تعطيل' : 'تفعيل'}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              destructive
                              disabled={category.productCount > 0}
                              onSelect={() => {
                                setPendingDelete(category);
                                confirm.request();
                              }}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                              {category.productCount > 0 ? 'حذف (له منتجات)' : 'حذف'}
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

        {categories ? (
          <Pagination
            meta={categories.meta}
            onPageChange={setPage}
            isFetching={categoriesQuery.isFetching}
          />
        ) : null}
      </Card>

      <div className="flex items-start gap-2 text-xs text-slate-500">
        <Tags className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <p>
          يُولَّد الرابط المختصر لكل تصنيف من اسمه ويتحدّث عند تغيير الاسم. روابط المنتجات
          القديمة تبقى تعمل لأن رابط كل منتج يتبعه هو.
        </p>
      </div>

      <CategoryDialog
        open={isCreating || editing !== null}
        category={editing}
        onClose={() => {
          setIsCreating(false);
          setEditing(null);
        }}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={confirm.open}
        onOpenChange={(open) => {
          if (!open) {
            confirm.close();
            setPendingDelete(null);
          }
        }}
        title={pendingDelete ? `حذف «${pendingDelete.name}»؟` : 'حذف التصنيف؟'}
        description="لا يحتوي هذا التصنيف على أي منتجات، لذا لا يغيّر حذفه شيئاً آخر. لا يمكن التراجع عن هذا الإجراء."
        confirmLabel="حذف التصنيف"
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

/**
 * Create/edit dialog.
 *
 * Remounted per record via the `key` on `open`-relevant state, so the fields always
 * start from the record being edited rather than from whatever was there last.
 */
function CategoryDialog({
  open,
  category,
  onClose,
  onSaved,
}: {
  open: boolean;
  category: Category | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEditing = Boolean(category);
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [imageUrl, setImageUrl] = React.useState('');
  const [sortOrder, setSortOrder] = React.useState('0');
  const [isActive, setIsActive] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});

  // Reset whenever the dialog opens for a different record.
  React.useEffect(() => {
    if (!open) {
      return;
    }
    setName(category?.name ?? '');
    setDescription(category?.description ?? '');
    setImageUrl(category?.imageUrl ?? '');
    setSortOrder(String(category?.sortOrder ?? 0));
    setIsActive(category?.isActive ?? true);
    setError(null);
    setFieldErrors({});
  }, [open, category]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const body = {
        name: name.trim(),
        description: description.trim() || undefined,
        imageUrl: imageUrl.trim() || undefined,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      };

      return isEditing
        ? adminApi.categories.update(category!.id, body)
        : adminApi.categories.create(body);
    },
    onSuccess: () => {
      toast.success(isEditing ? 'تم حفظ التصنيف' : 'تم إنشاء التصنيف');
      onSaved();
      onClose();
    },
    onError: (caught) => {
      if (caught instanceof ApiError && caught.fieldErrors) {
        setFieldErrors(caught.fieldErrors);
      }
      setError(caught instanceof ApiError ? caught.message : 'تعذّر حفظ التصنيف.');
    },
  });

  return (
    <Dialog open={open} onOpenChange={(next) => (!next && !saveMutation.isPending ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'تعديل تصنيف' : 'تصنيف جديد'}</DialogTitle>
          <DialogDescription>
            تظهر التصنيفات كأقسام في واجهة المتجر وكعوامل تصفية في قوائمك.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            setError(null);
            setFieldErrors({});
            saveMutation.mutate();
          }}
          className="space-y-4"
          noValidate
        >
          {error ? <Alert tone="error">{error}</Alert> : null}

          <Field
            label="الاسم"
            htmlFor="category-name"
            required
            error={fieldErrors.name?.[0]}
            hint="كما يراه الزبائن، مثل: قواطع كهربائية."
          >
            <Input
              id="category-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              hasError={Boolean(fieldErrors.name)}
              autoFocus
              required
            />
          </Field>

          <Field
            label="الوصف"
            htmlFor="category-description"
            error={fieldErrors.description?.[0]}
          >
            <Textarea
              id="category-description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="ما الذي ينتمي إلى هذا التصنيف."
            />
          </Field>

          <Field
            label="رابط الصورة"
            htmlFor="category-image"
            error={fieldErrors.imageUrl?.[0]}
            hint="اختياري. الصق رابطاً، أو ارفع صورة ضمن منتج وانسخ عنوانها."
          >
            <Input
              id="category-image"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              placeholder="https://…"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="ترتيب العرض"
              htmlFor="category-sort"
              error={fieldErrors.sortOrder?.[0]}
              hint="الأرقام الأصغر تظهر أولاً."
            >
              <Input
                id="category-sort"
                inputMode="numeric"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
              />
            </Field>

            <Field label="الظهور" htmlFor="category-active">
              <NativeSelect
                id="category-active"
                value={isActive ? 'true' : 'false'}
                onChange={(event) => setIsActive(event.target.value === 'true')}
              >
                <option value="true">ظاهر في واجهة المتجر</option>
                <option value="false">مخفي</option>
              </NativeSelect>
            </Field>
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose} disabled={saveMutation.isPending}>
              إلغاء
            </Button>
            <Button type="submit" isLoading={saveMutation.isPending}>
              {isEditing ? 'حفظ التعديلات' : 'إنشاء التصنيف'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
