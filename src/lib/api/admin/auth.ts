import { AUTH_API_URL } from '@/lib/env';
import type { AdminProfile } from '@/types/api';

import { request } from '../api';

/**
 * Admin session.
 *
 * Login is the one request in this application with `authenticated: false`: no
 * session exists yet, so there is no CSRF token to echo. Cookies still travel —
 * that is what lets the browser *store* the session the response sets (see
 * `request` in `../api`).
 *
 * All auth endpoints use `AUTH_API_URL` (same-origin in production) so that the
 * Next.js proxy at `/api/admin/auth/*` can intercept the request and forward it
 * to Cloud Run server-to-server. This makes the session cookie first-party for
 * the frontend origin, which is what Safari/iOS requires.
 */
export const authApi = {
  async login(credentials: { username: string; password: string }): Promise<AdminProfile> {
    return request<AdminProfile>('/api/admin/auth/login', {
      method: 'POST',
      body: credentials,
      authenticated: false,
      baseUrl: AUTH_API_URL,
    });
  },

  async logout(): Promise<{ signedOut: boolean }> {
    return request<{ signedOut: boolean }>('/api/admin/auth/logout', {
      method: 'POST',
      authenticated: true,
      baseUrl: AUTH_API_URL,
    });
  },

  async me(): Promise<AdminProfile> {
    return request<AdminProfile>('/api/admin/auth/me', {
      authenticated: true,
      baseUrl: AUTH_API_URL,
    });
  },

  /**
   * Update the signed-in owner's own profile.
   *
   * Both fields are optional and mean "leave it alone" when omitted — the endpoint
   * acts on the session's account, so no id is ever sent. The API answers with the
   * fresh profile and re-issues the session cookie; `credentials: 'include'` in the
   * HTTP layer is what lets the browser store it.
   */
  async updateProfile(body: {
    username?: string;
    currentPassword?: string;
    newPassword?: string;
  }): Promise<AdminProfile> {
    return request<AdminProfile>('/api/admin/auth/profile', {
      method: 'PATCH',
      body,
      authenticated: true,
      baseUrl: AUTH_API_URL,
    });
  },
};
