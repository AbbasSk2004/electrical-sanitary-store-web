'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import { Toaster } from 'sonner';

import { ApiError } from '@/lib/api/api';

/**
 * Client-side providers, mounted once in the root layout.
 *
 * ## TanStack Query defaults, and why each one
 *
 *   • `staleTime: 30s` — the admin screens are used in bursts (open a list, edit a
 *     row, come back). Within half a minute the cached data is trusted, so
 *     navigating back does not trigger a spinner for data the owner just saw.
 *   • `refetchOnWindowFocus: false` — a shop's figures do not change because the
 *     owner alt-tabbed back to the browser. Refetching on focus would produce a
 *     stream of requests and a table that visibly re-renders while being read.
 *   • `retry` — one retry, except for 4xx. A 401 will never succeed on a second
 *     attempt, and retrying a 409 (a business rule refusing the action) would be
 *     absurd.
 *
 * The toaster is mounted here rather than per-area so a success message survives a
 * navigation and looks identical on both surfaces.
 */
function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
            return false;
          }
          return failureCount < 1;
        },
      },
      mutations: {
        // A mutation that failed for a business reason must not silently retry:
        // the owner needs to see why it was refused.
        retry: false,
      },
    },
  });
}

export function Providers({ children }: { children: React.ReactNode }) {
  // Created in state, not at module scope: a module-level client would be shared
  // across requests on the server and leak one visitor's cache into another's.
  const [queryClient] = React.useState(makeQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        position="top-center"
        closeButton
        // Sonner lays the toast out with a direction of its own; without this it
        // would keep a left-to-right layout inside a right-to-left page.
        dir="rtl"
        toastOptions={{
          classNames: {
            toast: 'rounded-lg border border-slate-200 shadow-[var(--shadow-raised)] text-sm',
            title: 'font-medium text-slate-900',
            description: 'text-slate-600',
            success: '[&_[data-icon]]:text-emerald-600',
            error: '[&_[data-icon]]:text-rose-600',
          },
        }}
      />
    </QueryClientProvider>
  );
}
