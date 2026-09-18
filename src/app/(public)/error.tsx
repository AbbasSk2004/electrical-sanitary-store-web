'use client';

import { RefreshCw } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

/**
 * Storefront error boundary.
 *
 * A public page failing should look like a shop with a temporary problem, not a stack
 * trace. The `digest` is shown because it is what a hosting provider's logs key on —
 * a customer can quote it, and it reveals nothing about the system.
 *
 * The error itself is deliberately not rendered: it can contain internal detail
 * (a database hostname, a query fragment) that has no business on a public page.
 */
export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    // Logged to the browser console only, where a developer can see it. No
    // third-party reporting is wired up, and adding one silently would be a
    // decision the owner should make consciously.
    console.error('Storefront error:', error.message, error.digest);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg px-4 py-24 sm:px-6">
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            حدث خطأ ما
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            تعذّر تحميل هذه الصفحة. الأمر مؤقت عادةً — يرجى المحاولة مرة أخرى.
          </p>

          <Button onClick={reset} icon={<RefreshCw className="h-4 w-4" />}>
            إعادة المحاولة
          </Button>

          {error.digest ? (
            <p className="text-xs text-slate-400">
              المرجع: <code className="font-mono">{error.digest}</code>
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
