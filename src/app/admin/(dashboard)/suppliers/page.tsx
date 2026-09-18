'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, MoreVertical, Pencil, Phone, Plus, Power, Store, Trash2 } from 'lucide-react';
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
import type { Supplier } from '@/types/api';

/**
 * Suppliers.
 *
 * Deliberately minimal — a name and contact details. There is no balance, no statement
 * and no payables, because every purchase in this shop is paid in cash at the counter.
 * A supplier is a label on a purchase, not a ledger, and the screen says so rather than
 * inviting the owner to expect a feature that is not there.
 */
export default function SuppliersPage() {
  const queryClient = useQueryClient();

  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [editing, setEditing] = React.useState<Supplier | null>(null);
  const [isCreating, setIsCreating] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState<Supplier | null>(null);
  const confirm = useConfirmAction();

  const suppliersQuery = useQuery({
    queryKey: ['admin', 'suppliers', { search, page }],
    queryFn: () => adminApi.suppliers.list({ search: search || undefined, page, pageSize: 10 }),
  });

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'suppliers'] });
  }

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.suppliers.remove(id),
    onSuccess: () => {
      toast.success('تم حذف المورّد');
      confirm.close();
      setPendingDelete(null);
      refresh();
    },
    onError: (error) => {
      confirm.setError(
        error instanceof ApiError ? error.message : 'تعذّر حذف المورّد.',
      );
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.suppliers.update(id, { isActive }),
    onSuccess: () => {
      refresh();
    },
    onError: () => toast.error('تعذّر تحديث المورّد.'),
  });

  const suppliers = suppliersQuery.data;

  return (
    <div className="space-y-5">
      <PageHeader
        title="الموردون"
        description="ممن تشتري. تُدفع المشتريات نقداً، لذا لا توجد أرصدة تُتابَع هنا."
        actions={
          <Button
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditing(null);
              setIsCreating(true);
            }}
          >
            إضافة مورّد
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
            placeholder="ابحث بالاسم أو الهاتف…"
            className="max-w-sm"
          />
        </ListToolbar>

        {suppliersQuery.isError ? (
          <div className="p-5">
            <QueryError error={suppliersQuery.error} onRetry={() => void suppliersQuery.refetch()} />
          </div>
        ) : (
          <TableScroll>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>المورّد</TableHeaderCell>
                  <TableHeaderCell className="hidden md:table-cell">بيانات التواصل</TableHeaderCell>
                  <TableHeaderCell numeric>المشتريات</TableHeaderCell>
                  <TableHeaderCell className="hidden sm:table-cell">الحالة</TableHeaderCell>
                  <TableHeaderCell className="w-12">
                    <span className="sr-only">إجراءات</span>
                  </TableHeaderCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {suppliersQuery.isPending ? (
                  <LoadingRows rows={5} columns={5} />
                ) : (suppliers?.items.length ?? 0) === 0 ? (
                  <TableEmptyState
                    colSpan={5}
                    title={search ? 'لا موردين مطابقين' : 'لا موردون بعد'}
                    description={
                      search
                        ? 'جرّب كلمة بحث أخرى.'
                        : 'أضف الجهات التي تشتري منها لتسجيل المشتريات باسمها.'
                    }
                    action={
                      search ? undefined : (
                        <Button
                          size="sm"
                          icon={<Plus className="h-4 w-4" />}
                          onClick={() => setIsCreating(true)}
                        >
                          إضافة مورّد
                        </Button>
                      )
                    }
                  />
                ) : (
                  suppliers?.items.map((supplier) => (
                    <TableRow key={supplier.id} interactive>
                      <TableCell>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {supplier.name}
                          </p>
                          {supplier.address ? (
                            <p className="truncate text-xs text-slate-500">{supplier.address}</p>
                          ) : null}
                        </div>
                      </TableCell>

                      <TableCell className="hidden md:table-cell">
                        <div className="space-y-0.5">
                          {supplier.phone ? (
                            <span className="flex items-center gap-1.5 text-xs text-slate-600">
                              <Phone className="h-3 w-3 text-slate-400" aria-hidden="true" />
                              {supplier.phone}
                            </span>
                          ) : null}
                          {!supplier.phone && !supplier.address ? (
                            <span className="text-xs text-slate-400">لا بيانات تواصل</span>
                          ) : null}
                        </div>
                      </TableCell>

                      <TableCell numeric>
                        <span className="text-sm tabular text-slate-700">
                          {formatNumber(supplier.purchaseCount)}
                        </span>
                      </TableCell>

                      <TableCell className="hidden sm:table-cell">
                        <ActiveBadge isActive={supplier.isActive} />
                      </TableCell>

                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`إجراءات ${supplier.name}`}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem onSelect={() => setEditing(supplier)}>
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                              تعديل
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() =>
                                toggleActiveMutation.mutate({
                                  id: supplier.id,
                                  isActive: !supplier.isActive,
                                })
                              }
                            >
                              <Power className="h-4 w-4" aria-hidden="true" />
                              {supplier.isActive ? 'تعطيل' : 'تفعيل'}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              destructive
                              disabled={supplier.purchaseCount > 0}
                              onSelect={() => {
                                setPendingDelete(supplier);
                                confirm.request();
                              }}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                              {supplier.purchaseCount > 0 ? 'حذف (له مشتريات)' : 'حذف'}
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

        {suppliers ? (
          <Pagination
            meta={suppliers.meta}
            onPageChange={setPage}
            isFetching={suppliersQuery.isFetching}
          />
        ) : null}
      </Card>

      <div className="flex items-start gap-2 text-xs text-slate-500">
        <Store className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <p>
          لا يمكن حذف مورّد له سجل مشتريات — فالسجلات تشير إليه. عطّله بدلاً من ذلك لإخفائه
          من المشتريات الجديدة.
        </p>
      </div>

      <SupplierDialog
        open={isCreating || editing !== null}
        supplier={editing}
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
        title={pendingDelete ? `حذف «${pendingDelete.name}»؟` : 'حذف المورّد؟'}
        description="لا توجد مشتريات مسجّلة على هذا المورّد، لذا لا يغيّر حذفه شيئاً آخر."
        confirmLabel="حذف المورّد"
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

function SupplierDialog({
  open,
  supplier,
  onClose,
  onSaved,
}: {
  open: boolean;
  supplier: Supplier | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEditing = Boolean(supplier);

  const [name, setName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [address, setAddress] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [isActive, setIsActive] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});

  React.useEffect(() => {
    if (!open) {
      return;
    }
    setName(supplier?.name ?? '');
    setPhone(supplier?.phone ?? '');
    setAddress(supplier?.address ?? '');
    setNotes(supplier?.notes ?? '');
    setIsActive(supplier?.isActive ?? true);
    setError(null);
    setFieldErrors({});
  }, [open, supplier]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const body = {
        name: name.trim(),
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
        isActive,
      };

      return isEditing
        ? adminApi.suppliers.update(supplier!.id, body)
        : adminApi.suppliers.create(body);
    },
    onSuccess: () => {
      toast.success(isEditing ? 'تم حفظ المورّد' : 'تم إنشاء المورّد');
      onSaved();
      onClose();
    },
    onError: (caught) => {
      if (caught instanceof ApiError && caught.fieldErrors) {
        setFieldErrors(caught.fieldErrors);
      }
      setError(caught instanceof ApiError ? caught.message : 'تعذّر حفظ المورّد.');
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (!next && !saveMutation.isPending ? onClose() : undefined)}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'تعديل مورّد' : 'مورّد جديد'}</DialogTitle>
          <DialogDescription>
            بيانات التواصل للرجوع إليها — لا شيء هنا يظهر للزبائن.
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

          <Field label="الاسم" htmlFor="supplier-name" required error={fieldErrors.name?.[0]}>
            <Input
              id="supplier-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              hasError={Boolean(fieldErrors.name)}
              placeholder="مؤسسة بيروت للكهرباء"
              autoFocus
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="الهاتف" htmlFor="supplier-phone" error={fieldErrors.phone?.[0]}>
              <Input
                id="supplier-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                prefix={<Phone className="h-4 w-4" />}
                placeholder="01 123 456"
              />
            </Field>

            <Field label="العنوان" htmlFor="supplier-address" error={fieldErrors.address?.[0]}>
              <Input
                id="supplier-address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                prefix={<MapPin className="h-4 w-4" />}
                placeholder="سن الفيل، بيروت"
              />
            </Field>
          </div>

          <Field
            label="ملاحظات"
            htmlFor="supplier-notes"
            error={fieldErrors.notes?.[0]}
            hint="أيام التوصيل، الحد الأدنى للطلب، من تسأل عنه."
          >
            <Textarea
              id="supplier-notes"
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="يوصّل أيام الثلاثاء. اسأل عن كريم."
            />
          </Field>

          <Field label="الحالة" htmlFor="supplier-active">
            <NativeSelect
              id="supplier-active"
              value={isActive ? 'true' : 'false'}
              onChange={(event) => setIsActive(event.target.value === 'true')}
            >
              <option value="true">فعّال — متاح لمشتريات جديدة</option>
              <option value="false">غير فعّال — مخفي من نموذج الشراء</option>
            </NativeSelect>
          </Field>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={saveMutation.isPending}
            >
              إلغاء
            </Button>
            <Button type="submit" isLoading={saveMutation.isPending}>
              {isEditing ? 'حفظ التعديلات' : 'إنشاء المورّد'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
