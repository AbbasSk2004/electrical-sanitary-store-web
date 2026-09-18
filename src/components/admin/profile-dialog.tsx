'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert } from '@/components/ui/feedback';
import { Field, FieldGroup } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { adminApi } from '@/lib/api/admin';
import { ApiError } from '@/lib/api/api';
import { SESSION_QUERY_KEY } from '@/lib/auth/use-session';
import type { AdminProfile } from '@/types/api';

/**
 * The owner's own profile — username and password.
 *
 * ## Why this is a dialog and not a page
 *
 * There is one account and two fields. A route would need its own loading state, its
 * own guard and its own way back for an edit that takes ten seconds; a dialog reuses
 * all three from where the owner already is.
 *
 * ## What it does not decide
 *
 * Nothing here validates the username or the password policy. Both live in the API's
 * `UpdateProfileDto`, and the API's answer is what the fields report — one set of
 * rules, in one place, so a rule cannot be enforced differently in two of them. The
 * only checks below are the ones a server cannot make: whether the two password
 * fields match each other, and whether there is anything to save at all.
 *
 * ## Why the session cache is written rather than invalidated
 *
 * `PATCH /auth/profile` answers with the profile it just wrote, built from the row
 * itself. Storing that response as the session's value updates the header's username
 * immediately, with no refetch and no second copy of the user's identity — `/auth/me`
 * remains the source of truth, and the next read comes from it.
 */
export function ProfileDialog({
  open,
  profile,
  onClose,
}: {
  open: boolean;
  profile: AdminProfile | undefined;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();

  const [username, setUsername] = React.useState('');
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});

  React.useEffect(() => {
    if (!open) {
      return;
    }

    setUsername(profile?.username ?? '');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError(null);
    setFieldErrors({});
    // Keyed to the username *string*, not to the profile object: the session query
    // refetches when the window regains focus, and a new object with the same
    // username must not wipe what the owner is halfway through typing.
  }, [open, profile?.username]);

  const saveMutation = useMutation({
    mutationFn: (body: { username?: string; currentPassword?: string; newPassword?: string }) =>
      adminApi.auth.updateProfile(body),
    onSuccess: (updated) => {
      queryClient.setQueryData(SESSION_QUERY_KEY, updated);
      toast.success('تم حفظ بيانات الحساب');
      onClose();
    },
    onError: (caught) => {
      if (caught instanceof ApiError && caught.fieldErrors) {
        setFieldErrors(caught.fieldErrors);
      }
      setError(caught instanceof ApiError ? caught.message : 'تعذّر حفظ البيانات.');
    },
  });

  const nextUsername = username.trim();
  const changesUsername = nextUsername.length > 0 && nextUsername !== profile?.username;
  const changesPassword = newPassword.length > 0;
  const hasChanges = changesUsername || changesPassword;

  function submit() {
    setError(null);
    setFieldErrors({});

    if (!hasChanges) {
      setError('لا يوجد تغيير لحفظه.');
      return;
    }

    if (changesPassword && currentPassword.length === 0) {
      setFieldErrors({ currentPassword: ['أدخل كلمة المرور الحالية لتغييرها.'] });
      return;
    }

    if (changesPassword && newPassword !== confirmPassword) {
      setFieldErrors({ confirmPassword: ['كلمتا المرور غير متطابقتين.'] });
      return;
    }

    saveMutation.mutate({
      ...(changesUsername ? { username: nextUsername } : {}),
      ...(changesPassword ? { currentPassword, newPassword } : {}),
    });
  }

  return (
    <Dialog
      open={open}
      // A save in flight must finish: closing now would leave the owner unsure whether
      // the change was applied, and the next `/auth/me` would be the only way to find
      // out.
      onOpenChange={(next) => (!next && !saveMutation.isPending ? onClose() : undefined)}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تعديل الملف الشخصي</DialogTitle>
          <DialogDescription>
            بيانات الدخول إلى لوحة التحكم. لا تظهر للزبائن ولا تؤثّر على المتجر.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
          className="space-y-5"
          noValidate
        >
          {error ? <Alert tone="error">{error}</Alert> : null}

          <FieldGroup title="الحساب">
            <Field
              label="اسم المستخدم"
              htmlFor="profile-username"
              required
              error={fieldErrors.username?.[0]}
              aside={profile ? `الحالي: ${profile.username}` : undefined}
              hint="يُستخدم لتسجيل الدخول. يُقبل بالحروف الصغيرة وبدون فراغات في الأطراف."
            >
              <Input
                id="profile-username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                hasError={Boolean(fieldErrors.username)}
                autoComplete="username"
                spellCheck={false}
                required
              />
            </Field>
          </FieldGroup>

          <FieldGroup title="كلمة المرور" description="اتركها فارغة إن لم ترغب بتغييرها.">
            <Field
              label="كلمة المرور الحالية"
              htmlFor="profile-current-password"
              error={fieldErrors.currentPassword?.[0]}
            >
              <Input
                id="profile-current-password"
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                hasError={Boolean(fieldErrors.currentPassword)}
                autoComplete="current-password"
              />
            </Field>

            <Field
              label="كلمة المرور الجديدة"
              htmlFor="profile-new-password"
              error={fieldErrors.newPassword?.[0]}
              hint="8 أحرف على الأقل. تُخزَّن مشفّرة ولا تُحفظ كنص صريح."
            >
              <Input
                id="profile-new-password"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                hasError={Boolean(fieldErrors.newPassword)}
                autoComplete="new-password"
              />
            </Field>

            <Field
              label="تأكيد كلمة المرور الجديدة"
              htmlFor="profile-confirm-password"
              error={fieldErrors.confirmPassword?.[0]}
            >
              <Input
                id="profile-confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                hasError={Boolean(fieldErrors.confirmPassword)}
                autoComplete="new-password"
              />
            </Field>
          </FieldGroup>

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
              حفظ التعديلات
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
