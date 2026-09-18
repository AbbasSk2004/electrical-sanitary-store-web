import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { Metadata } from 'next';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { settingsApi } from '@/lib/api/public';
import { generalEnquiryMessage, whatsappLink } from '@/lib/whatsapp';

/**
 * Contact and visiting information.
 *
 * A server component with no interactive state: the page exists so a customer can
 * find the shop, call it, or open a chat. The address is rendered as plain text rather
 * than an embedded map — a map widget would add a third-party script and a few hundred
 * kilobytes to a page whose whole job is to display four lines of text.
 */
export async function generateMetadata(): Promise<Metadata> {
  const settings = await settingsApi.get();

  return {
    title: 'تواصل وساعات العمل',
    description: `العنوان ورقم الهاتف وساعات العمل وواتساب ${settings.storeName}.`,
    alternates: { canonical: '/contact' },
  };
}

export default async function ContactPage() {
  const settings = await settingsApi.get();
  const whatsappConfigured = settings.whatsappNumber.trim().length > 0;

  const details = [
    settings.address
      ? { icon: MapPin, label: 'العنوان', value: settings.address }
      : null,
    settings.openingHours
      ? { icon: Clock, label: 'ساعات العمل', value: settings.openingHours }
      : null,
    settings.phone
      ? {
          icon: Phone,
          label: 'الهاتف',
          value: settings.phone,
          href: `tel:${settings.phone.replace(/\s/g, '')}`,
        }
      : null,
    settings.email
      ? {
          icon: Mail,
          label: 'البريد الإلكتروني',
          value: settings.email,
          href: `mailto:${settings.email}`,
        }
      : null,
  ].filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          تواصل معنا
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          أسرع طريقة للوصول إلينا هي واتساب — نرد عادةً خلال دقائق في ساعات العمل.
        </p>
      </header>

      {whatsappConfigured ? (
        <div className="mt-8">
          <a
            href={whatsappLink(settings.whatsappNumber, generalEnquiryMessage(settings.storeName))}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-whatsapp text-base font-medium text-white transition-colors hover:bg-whatsapp-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-whatsapp focus-visible:ring-offset-2"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            راسلنا على واتساب
          </a>
        </div>
      ) : null}

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>معلومات المتجر</CardTitle>
        </CardHeader>
        <CardContent>
          {details.length === 0 ? (
            <p className="text-sm text-slate-500">
              لم ينشر المتجر معلومات التواصل بعد.
            </p>
          ) : (
            <dl className="divide-y divide-slate-100">
              {details.map((detail) => (
                <div key={detail.label} className="flex gap-3 py-3.5 first:pt-0 last:pb-0">
                  <dt className="flex w-36 shrink-0 items-center gap-2 text-sm font-medium text-slate-500">
                    <detail.icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    {detail.label}
                  </dt>
                  <dd className="text-sm leading-relaxed text-slate-800">
                    {detail.href ? (
                      <a
                        href={detail.href}
                        className="transition-colors hover:text-brand-700 hover:underline"
                      >
                        {detail.value}
                      </a>
                    ) : (
                      detail.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>كيف تتم عملية الطلب</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm leading-relaxed text-slate-600">
          <p>
            تصفّح الكتالوج، وافتح المنتج الذي تريده واضغط{' '}
            <span className="font-medium text-slate-800">اطلب عبر واتساب</span>. تُكتب الرسالة
            نيابةً عنك، مع رمز المنتج والسعر المعروض.
          </p>
          <p>
            نؤكد لك التوفّر والسعر النهائي ومدة التحضير. لا يُحصَّل أي مبلغ عبر الموقع.
          </p>
          <p>
            الاستلام من المتجر، أو اسأل عن التوصيل للطلبات الأكبر. الدفع نقداً عند الاستلام أو
            التوصيل.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
