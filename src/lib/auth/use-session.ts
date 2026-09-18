'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';

import { adminApi } from '@/lib/api/admin';
import { ApiError } from '@/lib/api/api';
import type { AdminProfile } from '@/types/api';

/**
 * The admin session, as the frontend sees it.
 *
 * ## What this is and is not
 *
 * It is a **UX affordance**: it knows whether to render the admin shell or redirect
 * to login, and it gives the header a name to greet. It is *not* security. The
 * session itself is an HttpOnly cookie the browser sends on every admin request, and
 * the API independently rejects any request without a valid one. Deleting this hook
 * would change what the owner sees; it would not change what anyone can access.
 *
 * ## Why the 401 drives everything
 *
 * The API is the only thing that can answer "am I signed in?", so this hook asks it
 * and treats a 401 as the single source of truth. There is no client-side token, no
 * `localStorage` flag and no decode-the-JWT-to-read-the-expiry trick: all three
 * would be ways of guessing at something the server already knows.
 */

export const SESSION_QUERY_KEY = ['admin', 'session'] as const;

export interface UseSessionResult {
  profile: AdminProfile | undefined;
  isLoading: boolean;
  isAuthenticated: boolean;
  signOut: () => Promise<void>;
  isSigningOut: boolean;
}

export function useSession(): UseSessionResult {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data, isPending, isError, error } = useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: adminApi.auth.me,
    // A 401 is a definitive answer, not a transient failure.
    retry: false,
    staleTime: 60_000,
    // Re-check when the owner returns to the tab: their session may have expired
    // while they were away, and silently failing every subsequent save would be a
    // worse experience than a redirect.
    refetchOnWindowFocus: true,
  });

  const isUnauthorized = isError && error instanceof ApiError && error.isUnauthorized;

  const signOutMutation = useMutation({
    mutationFn: adminApi.auth.logout,
    onSettled: () => {
      // Whatever the server said, the local view of the session is no longer valid.
      queryClient.setQueryData(SESSION_QUERY_KEY, null);
      queryClient.removeQueries({ queryKey: ['admin'] });
    },
    onError: () => {
      // A failed logout still leaves the user signed out locally; saying so is
      // better than pretending the click did nothing.
      toast.error('تم تسجيل الخروج محلياً، لكن الخادم لم يؤكّد ذلك.');
    },
  });

  const signOut = React.useCallback(async () => {
    await signOutMutation.mutateAsync();
    router.replace('/admin/login');
    router.refresh();
  }, [signOutMutation, router]);

  return {
    profile: data,
    isLoading: isPending,
    isAuthenticated: Boolean(data) && !isUnauthorized,
    signOut,
    isSigningOut: signOutMutation.isPending,
  };
}
