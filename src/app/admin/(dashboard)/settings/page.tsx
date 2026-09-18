'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ImagePlus, Save, Trash2, Upload } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { toast } from 'sonner';

import { LoadingBlock, PageHeader, QueryError } from '@/components/admin/screen';
import { useSettings } from '@/components/settings-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert } from '@/components/ui/feedback';
import { Field, FieldGroup } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { adminApi } from '@/lib/api/admin';
import { ApiError } from '@/lib/api/api';
import type { AdminStoreSettings } from '@/types/api';

/**
 * Store settings.
 *
 * ## The WhatsApp number is the important field on this page
 *
 * It is the shop's entire ordering mechanism. Left blank, every "Order via WhatsApp" button
 * on the storefront is replaced with a note telling customers to call instead — which is
 * honest, but it is also lost sales. The page says so, and warns when the field is empty.
 *
 * ## Why the phone number is validated to digits only
 *
 * It is interpolated into a `wa.me/` link, where any punctuation produces a link that
 * opens nothing. A broken link is the worst failure mode here, because the customer
 * believes they contacted the shop.
 *
 * ## Empty means "clear"
 *
 * Every field here can be emptied, and an empty value removes it from the storefront
 * rather than filling it with a placeholder. That is why these fields deliberately do not
 * use the `trimOrUndefined` transform the other DTOs use.
 *
 * ## The logo is uploaded on save, and the one it replaces is deleted
 *
 * Choosing a file stages it; pressing Save uploads it and stores the URL together with
 * the provider's `public_id`. That id is the whole reason the pair is sent: it tells the
 * API which previous asset it owns and may delete once the new one is in place, while a
 * logo that is merely a pasted URL carries no id and is therefore never deleted from
 * anywhere. One logo, one stored asset — never a growing pile of abandoned ones.
 */
export default function SettingsPage() {
  const queryClient = useQueryClient();

  const settingsQuery = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: adminApi.settings.get,
  });

  if (settingsQuery.isPending) {
    return (
      <>
        <PageHeader title="الإعدادات" />
        <Card>
          <LoadingBlock lines={8} />
        </Card>
      </>
    );
  }

  if (settingsQuery.isError) {
    return (
      <>
        <PageHeader title="الإعدادات" />
        <QueryError error={settingsQuery.error} onRetry={() => void settingsQuery.refetch()} />
      </>
    );
  }

  return (
    <SettingsForm
      // Remounts when the cached settings object is replaced, so the form fields start
      // from the server's values rather than from a stale local copy.
      key={settingsQuery.dataUpdatedAt}
      initial={settingsQuery.data}
      onSaved={(saved) => {
        queryClient.setQueryData(['admin', 'settings'], saved);
        void queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
      }}
    />
  );
}

function SettingsForm({
  initial,
  onSaved,
}: {
  initial: AdminStoreSettings;
  onSaved: (saved: AdminStoreSettings) => void;
}) {
  const { currencySymbol } = useSettings();

  const [values, setValues] = React.useState({
    storeName: initial.storeName,
    tagline: initial.tagline,
    description: initial.description,
    logoUrl: initial.logoUrl,
    // Round-tripped so the API can tell an asset it owns from an external URL.
    logoPublicId: initial.logoPublicId,
    whatsappNumber: initial.whatsappNumber,
    phone: initial.phone,
    email: initial.email,
    address: initial.address,
    openingHours: initial.openingHours,
    currencyCode: initial.currencyCode,
    currencySymbol: initial.currencySymbol,
    socialFacebook: initial.social.facebook,
    socialInstagram: initial.social.instagram,
    defaultMinimumStock: String(initial.defaultMinimumStock),
  });

  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});

  // A logo chosen but not yet saved. It stays in the browser until Save, so picking a
  // file and then navigating away leaves nothing behind on the image host.
  const [logoFile, setLogoFile] = React.useState<File | null>(null);
  const logoFileInputRef = React.useRef<HTMLInputElement>(null);

  function set<K extends keyof typeof values>(key: K, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  /**
   * A hand-typed logo URL replaces whatever was there.
   *
   * It also clears the staged file and the stored `public_id`: the new logo is hosted
   * somewhere this shop does not control, so there is no asset of ours to delete later.
   */
  function setLogoUrl(url: string) {
    setLogoFile(null);
    setValues((current) => ({ ...current, logoUrl: url, logoPublicId: '' }));
  }

  const mutation = useMutation({
    mutationFn: async () => {
      // A newly chosen file is uploaded first, so the settings never point at an asset
      // that does not exist yet — and a file chosen but never saved never reaches the
      // image host at all. `publicId` is what later lets the API delete the logo this
      // one replaces; an external URL sends none, because it is not ours to delete.
      const logo = logoFile
        ? await adminApi.uploads.image(logoFile)
        : { imageUrl: values.logoUrl, publicId: values.logoPublicId };

      return adminApi.settings.update({
        ...values,
        logoUrl: logo.imageUrl,
        logoPublicId: logo.publicId,
        defaultMinimumStock: Number(values.defaultMinimumStock) || 0,
      });
    },
    onSuccess: (saved) => {
      toast.success('تم حفظ الإعدادات');
      setLogoFile(null);
      setError(null);
      setFieldErrors({});
      onSaved(saved);
    },
    onError: (caught) => {
      if (caught instanceof ApiError && caught.fieldErrors) {
        setFieldErrors(caught.fieldErrors);
      }
      setError(caught instanceof ApiError ? caught.message : 'تعذّر حفظ الإعدادات.');
    },
  });

  const whatsappMissing = values.whatsappNumber.trim().length === 0;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        setFieldErrors({});
        mutation.mutate();
      }}
      noValidate
      className="space-y-5"
    >
      <PageHeader
        title="الإعدادات"
        description="ما يراه الزبائن في واجهة المتجر، والرقم الذي يتواصلون عليه."
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href="/" target="_blank" rel="noopener noreferrer">
                عرض المتجر
              </Link>
            </Button>
            <Button type="submit" isLoading={mutation.isPending} icon={<Save className="h-4 w-4" />}>
              حفظ الإعدادات
            </Button>
          </>
        }
      />

      {error ? <Alert tone="error">{error}</Alert> : null}

      {whatsappMissing ? (
        <Alert tone="warning" title="الطلب عبر واتساب متوقف">
          لم يُضبط رقم واتساب، لذا تعرض واجهة المتجر تنبيهاً يطلب من الزبائن الاتصال بدل زر
          الطلب. أضف الرقم أدناه لإعادة تشغيل الطلب.
        </Alert>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>واجهة المتجر</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="اسم المتجر"
              htmlFor="storeName"
              required
              error={fieldErrors.storeName?.[0]}
              hint="يظهر في الترويسة والتذييل وعناوين الصفحات."
            >
              <Input
                id="storeName"
                value={values.storeName}
                onChange={(event) => set('storeName', event.target.value)}
                hasError={Boolean(fieldErrors.storeName)}
              />
            </Field>

            <Field
              label="الشعار المختصر"
              htmlFor="tagline"
              error={fieldErrors.tagline?.[0]}
              hint="سطر واحد تحت اسم المتجر، مثل: ما توفّره."
            >
              <Input
                id="tagline"
                value={values.tagline}
                onChange={(event) => set('tagline', event.target.value)}
              />
            </Field>

            <Field
              label="الوصف"
              htmlFor="description"
              error={fieldErrors.description?.[0]}
              hint="يُستخدم في الصفحة الرئيسية وكوصف الموقع في نتائج البحث."
            >
              <Textarea
                id="description"
                rows={3}
                value={values.description}
                onChange={(event) => set('description', event.target.value)}
              />
            </Field>

            <Field
              label="شعار المتجر"
              htmlFor="logoUrl"
              error={fieldErrors.logoUrl?.[0]}
              hint="ارفع صورة، أو الصق رابط صورة مستضافة. اتركه فارغاً لعرض الحرف الأول."
            >
              <div className="space-y-2">
                <input
                  ref={logoFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    if (file) {
                      setLogoFile(file);
                      setValues((current) => ({ ...current, logoUrl: '' }));
                    }
                    // Reset so choosing the same file twice still fires a change event.
                    event.target.value = '';
                  }}
                />

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    icon={<Upload className="h-4 w-4" />}
                    onClick={() => logoFileInputRef.current?.click()}
                  >
                    رفع شعار
                  </Button>

                  {logoFile ? (
                    <>
                      <span className="text-xs font-medium text-slate-700">{logoFile.name}</span>
                      <button
                        type="button"
                        onClick={() => setLogoFile(null)}
                        className="rounded p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        aria-label="إلغاء الشعار المختار"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : values.logoUrl ? (
                    <span className="text-xs text-slate-500">
                      {values.logoPublicId
                        ? 'الشعار الحالي مخزَّن على مضيف الصور، وسيُحذف عند استبداله.'
                        : 'الشعار الحالي رابط خارجي — لن يُحذف من أي مكان.'}
                    </span>
                  ) : null}
                </div>

                <Input
                  id="logoUrl"
                  value={values.logoUrl}
                  onChange={(event) => setLogoUrl(event.target.value)}
                  placeholder="https://…"
                  prefix={<ImagePlus className="h-4 w-4" />}
                />
              </div>
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>التواصل والطلب</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="رقم واتساب"
              htmlFor="whatsappNumber"
              error={fieldErrors.whatsappNumber?.[0]}
              required
              hint="أرقام فقط، مع رمز الدولة وبدون + أو مسافات. مثال: 96170123456"
            >
              <Input
                id="whatsappNumber"
                value={values.whatsappNumber}
                onChange={(event) => set('whatsappNumber', event.target.value)}
                hasError={Boolean(fieldErrors.whatsappNumber) || whatsappMissing}
                placeholder="96170123456"
                inputMode="tel"
              />
            </Field>

            {whatsappMissing ? (
              <p className="flex items-start gap-1.5 text-xs font-medium text-amber-700">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                بدون هذا الرقم لا يمكن للزبائن الطلب من الموقع.
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                ستفتح رسائل الطلب محادثة مع{' '}
                <span className="font-medium">+{values.whatsappNumber}</span>.
              </p>
            )}

            <Field label="الهاتف" htmlFor="phone" error={fieldErrors.phone?.[0]}>
              <Input
                id="phone"
                type="tel"
                value={values.phone}
                onChange={(event) => set('phone', event.target.value)}
                placeholder="+961 1 234 567"
              />
            </Field>

            <Field label="البريد الإلكتروني" htmlFor="email" error={fieldErrors.email?.[0]}>
              <Input
                id="email"
                type="email"
                value={values.email}
                onChange={(event) => set('email', event.target.value)}
                placeholder="shop@example.com"
              />
            </Field>

            <Field label="العنوان" htmlFor="address" error={fieldErrors.address?.[0]}>
              <Input
                id="address"
                value={values.address}
                onChange={(event) => set('address', event.target.value)}
                placeholder="الطريق الرئيسي، جل الديب، المتن"
              />
            </Field>

            <Field
              label="ساعات العمل"
              htmlFor="openingHours"
              error={fieldErrors.openingHours?.[0]}
              hint="تُعرض كما هي في الصفحة الرئيسية والتذييل وصفحة التواصل."
            >
              <Input
                id="openingHours"
                value={values.openingHours}
                onChange={(event) => set('openingHours', event.target.value)}
                placeholder="مفتوح كل يوم، 8:00 – 16:00"
              />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>العملة والمخزون</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="رمز العملة"
                  htmlFor="currencyCode"
                  error={fieldErrors.currencyCode?.[0]}
                  hint="ثلاثة أحرف، مثل USD."
                >
                  <Input
                    id="currencyCode"
                    value={values.currencyCode}
                    onChange={(event) => set('currencyCode', event.target.value.toUpperCase())}
                    maxLength={3}
                    hasError={Boolean(fieldErrors.currencyCode)}
                  />
                </Field>

                <Field
                  label="رمز العملة المكتوب"
                  htmlFor="currencySymbol"
                  error={fieldErrors.currencySymbol?.[0]}
                  hint="يظهر قبل كل سعر."
                >
                  <Input
                    id="currencySymbol"
                    value={values.currencySymbol}
                    onChange={(event) => set('currencySymbol', event.target.value)}
                    maxLength={5}
                  />
                </Field>
              </div>

              <Field
                label="حد إعادة الطلب الافتراضي"
                htmlFor="defaultMinimumStock"
                error={fieldErrors.defaultMinimumStock?.[0]}
                hint="يُملأ تلقائياً عند إضافة منتج جديد. يعتبر المنتج منخفض المخزون عند هذه الكمية أو أقل."
                aside={`تُعرض الأسعار بـ${currencySymbol}`}
              >
                <Input
                  id="defaultMinimumStock"
                  inputMode="numeric"
                  suffix="وحدة"
                  value={values.defaultMinimumStock}
                  onChange={(event) =>
                    set('defaultMinimumStock', event.target.value.replace(/[^\d]/g, ''))
                  }
                />
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>الشبكات الاجتماعية</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="رابط فيسبوك"
              htmlFor="socialFacebook"
              error={fieldErrors.socialFacebook?.[0]}
              hint="اختياري. يظهر في التذييل."
            >
              <Input
                id="socialFacebook"
                value={values.socialFacebook}
                onChange={(event) => set('socialFacebook', event.target.value)}
                placeholder="https://facebook.com/…"
              />
            </Field>

            <Field
              label="رابط إنستغرام"
              htmlFor="socialInstagram"
              error={fieldErrors.socialInstagram?.[0]}
              hint="اختياري. يظهر في التذييل."
            >
              <Input
                id="socialInstagram"
                value={values.socialInstagram}
                onChange={(event) => set('socialInstagram', event.target.value)}
                placeholder="https://instagram.com/…"
              />
            </Field>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
