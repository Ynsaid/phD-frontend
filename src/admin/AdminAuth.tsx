import {
  createContext, useCallback, useContext, useEffect, useMemo,
  useRef, useState, type ReactNode,
} from 'react'
import { authApi } from '@/api/auth.api'
import { ApiError } from '@/api/client'
import type { ApiAdmin } from '@/api/types'

type AuthState =
  | { status: 'checking' | 'anonymous' | 'error'; admin: null }
  | { status: 'authenticated'; admin: ApiAdmin }

type Mutation = 'signingIn' | 'signingOut'

interface AdminAuthValue {
  admin: ApiAdmin | null
  email: string | null
  status: AuthState['status']
  isAuthenticated: boolean
  pending: Mutation | null
  refreshSession: () => Promise<void>
  signIn: (email: string, password: string) => Promise<boolean>
  signOut: () => Promise<void>
}

const AdminAuthContext = createContext<AdminAuthValue | null>(null)

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'checking', admin: null })
  const [pending, setPending] = useState<Mutation | null>(null)
  const checkRef = useRef<AbortController | null>(null)
  const mutationRef = useRef<Mutation | null>(null)

  const cancelCheck = useCallback(() => {
    checkRef.current?.abort()
    checkRef.current = null
  }, [])

  const checkSession = useCallback(async (blocking = false) => {
    if (mutationRef.current) return
    cancelCheck()

    const controller = new AbortController()
    checkRef.current = controller
    if (blocking) setState({ status: 'checking', admin: null })

    try {
      const admin = await authApi.getCurrentAdmin(controller.signal)
      if (controller.signal.aborted || checkRef.current !== controller) return

      setState(admin
        ? { status: 'authenticated', admin }
        : { status: 'anonymous', admin: null })
    } catch {
      if (controller.signal.aborted || checkRef.current !== controller) return
      // Connection failure is not the same as an unauthenticated session.
      setState({ status: 'error', admin: null })
    } finally {
      if (checkRef.current === controller) checkRef.current = null
    }
  }, [cancelCheck])

  const refreshSession = useCallback(() => checkSession(true), [checkSession])

  useEffect(() => {
    void refreshSession()
    return cancelCheck
  }, [refreshSession, cancelCheck])

  // Revalidate a signed-in administrator periodically and on window focus.
  useEffect(() => {
    if (state.status !== 'authenticated') return

    const revalidate = () => {
      if (document.visibilityState === 'visible' && !checkRef.current) {
        void checkSession()
      }
    }
    const timer = window.setInterval(revalidate, 60_000)
    window.addEventListener('focus', revalidate)
    document.addEventListener('visibilitychange', revalidate)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', revalidate)
      document.removeEventListener('visibilitychange', revalidate)
    }
  }, [state.status, checkSession])

  const signIn = useCallback(async (email: string, password: string) => {
    if (mutationRef.current) return false
    mutationRef.current = 'signingIn'
    cancelCheck()
    setPending('signingIn')
    setState({ status: 'anonymous', admin: null })

    try {
      const admin = await authApi.login({ email: email.trim(), password })
      setState({ status: 'authenticated', admin })
      return true
    } catch (error) {
      setState({ status: 'anonymous', admin: null })
      if (error instanceof ApiError && [400, 401, 403].includes(error.status)) {
        return false
      }
      throw error
    } finally {
      mutationRef.current = null
      setPending(null)
    }
  }, [cancelCheck])

  const signOut = useCallback(async () => {
    if (mutationRef.current) return
    mutationRef.current = 'signingOut'
    cancelCheck()
    setPending('signingOut')

    try {
      await authApi.logout()
      setState({ status: 'anonymous', admin: null })
    } catch (error) {
      // Do not claim successful logout when the server did not confirm it.
      if (error instanceof ApiError && error.status === 401) {
        setState({ status: 'anonymous', admin: null })
        return
      }
      throw error
    } finally {
      mutationRef.current = null
      setPending(null)
    }
  }, [cancelCheck])

  const value = useMemo<AdminAuthValue>(() => ({
    admin: state.admin,
    email: state.admin?.email ?? null,
    status: state.status,
    isAuthenticated: state.status === 'authenticated',
    pending,
    refreshSession,
    signIn,
    signOut,
  }), [state, pending, refreshSession, signIn, signOut])

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}

export function useAdminAuth(): AdminAuthValue {
  const context = useContext(AdminAuthContext)
  if (!context) throw new Error('useAdminAuth must be used within AdminAuthProvider')
  return context
}
