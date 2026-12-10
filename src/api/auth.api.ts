import { api, ApiError } from './client'
import type { ApiAdmin } from './types'

export interface LoginCredentials {
  email: string
  password: string
}

function validateAdmin(admin: ApiAdmin): ApiAdmin {
  if (!admin || admin.role !== 'admin' || typeof admin.id !== 'string' ||
      typeof admin.email !== 'string' || !admin.id || !admin.email) {
    throw new ApiError(403, 'Administrator access required')
  }
  return admin
}

async function logout(): Promise<void> {
  await api.post<unknown>('/auth/sign-out', {}, { cache: 'no-store' })
}

export const authApi = {
  async login(credentials: LoginCredentials): Promise<ApiAdmin> {
    await api.post<unknown>('/auth/sign-in/email', {
      email: credentials.email,
      password: credentials.password,
    }, { cache: 'no-store' })

    // An authenticated account is not necessarily an administrator.
    try {
      return validateAdmin(await api.get<ApiAdmin>('/admin/me', {
        cache: 'no-store',
      }))
    } catch (error) {
      if (error instanceof ApiError && [401, 403].includes(error.status)) {
        // Best effort: end a newly created, non-admin session.
        try { await logout() } catch { /* Access remains denied. */ }
      }
      throw error
    }
  },

  async getCurrentAdmin(signal?: AbortSignal): Promise<ApiAdmin | null> {
    try {
      return validateAdmin(await api.get<ApiAdmin>('/admin/me', {
        signal,
        cache: 'no-store',
      }))
    } catch (error) {
      if (error instanceof ApiError && [401, 403].includes(error.status)) {
        return null
      }
      throw error
    }
  },

  logout,
}
