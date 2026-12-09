
import { api, ApiError } from './client';

import type { ApiAdmin } from './types';

export interface LoginCredentials {
  email: string;
  password: string;
}

export const authApi = {
  async login(
    credentials: LoginCredentials,
  ): Promise<ApiAdmin> {
    await api.post<unknown>(
      '/auth/sign-in/email',
      {
        email: credentials.email,
        password: credentials.password,
      },
    );

    return api.get<ApiAdmin>('/admin/me');
  },

  async getCurrentAdmin(
    signal?: AbortSignal,
  ): Promise<ApiAdmin | null> {
    try {
      return await api.get<ApiAdmin>(
        '/admin/me',
        { signal },
      );
    } catch (error) {
      if (
        error instanceof ApiError &&
        [401, 403].includes(error.status)
      ) {
        return null;
      }

      throw error;
    }
  },

  async logout(): Promise<void> {
    await api.post<unknown>(
      '/auth/sign-out',
      {},
    );
  },
};
