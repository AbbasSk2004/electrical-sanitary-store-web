'use client';

import { LogIn, Store } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { adminApi } from '@/lib/api/admin';
import { ApiError } from '@/lib/api/api';

/**
 * Admin sign-in.
 *
 * ## What this page does *not* do
 *
 * It does not store a token. On success the API sets an HttpOnly session cookie and
 * the browser keeps it; this page then navigates. There is no `localStorage` write, no
 * React state holding a credential, and nothing for a script on this origin to steal.
 *
 * It also does not reveal whether a username exists: the API answers every credential
 * failure with the same message and the same status, and this page shows whatever it
 * was told rather than guessing.
 *
 * ## Why a plain form and not React Hook Form
 *
 * Two fields with no cross-field rules and no optimistic state. `required` and the
 * browser's own validation cover what is needed here, and the server validates
 * authoritatively regardless. Adding a form library to this page would be more
 * machinery than content.
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await adminApi.auth.login({ username, password });
      toast.success('تم تسجيل الدخول');
      // Navigate directly to /admin. The AdminShell's useSession() hook calls
      // GET /api/admin/auth/me on mount, which validates the session cookie the
      // browser just stored and gates the shell behind it. No extra refresh is
      // needed: a second round-trip only races against the navigation on some
      // browsers (notably Safari/iOS) where document.reload() can abort the
      // client-side route transition before the session has been verified.
      router.replace('/admin');
    } catch (caught) {
      const message =
        caught instanceof ApiError
          ? caught.message
          : 'تعذّر الوصول إلى الخادم. تحقق من اتصالك وحاول مرة أخرى.';

      setError(message);
      // Clear the password so a retry does not resubmit a typo unchanged.
      setPassword('');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
            <Store className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">إدارة المتجر</h1>
          <p className="text-sm text-slate-500">سجّل الدخول لإدارة المتجر.</p>
        </div>

        <Card>
          <CardContent className="py-5">
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Field label="اسم المستخدم" htmlFor="username" required>
                <Input
                  id="username"
                  name="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  // Focused on load: this is the only thing to do on this page.
                  autoFocus
                  hasError={Boolean(error)}
                />
              </Field>

              <Field label="كلمة المرور" htmlFor="password" required>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                  hasError={Boolean(error)}
                />
              </Field>

              {error ? (
                <p
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800"
                >
                  {error}
                </p>
              ) : null}

              <Button
                type="submit"
                className="w-full"
                size="lg"
                isLoading={isSubmitting}
                icon={<LogIn className="h-4 w-4" />}
              >
                تسجيل الدخول
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="mt-5 text-center text-xs leading-relaxed text-slate-400">
          هذه المنطقة مخصّصة لصاحب المتجر. الزبائن يطلبون عبر{' '}
          <a href="/" className="underline underline-offset-2 hover:text-slate-600">
            المتجر الإلكتروني
          </a>{' '}
          وعبر واتساب.
        </p>
      </div>
    </div>
  );
}
