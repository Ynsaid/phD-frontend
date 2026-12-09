/**
 * PROTOTYPE-ONLY admin gate. This is a UX placeholder, not security:
 * production must authenticate with Supabase Auth and enforce the admin role in
 * Row Level Security policies and server functions for every write.
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

export const DEMO_ADMIN = { email: 'admin@phd.dz', password: 'demo1234' }
const SESSION_KEY = 'phd-library:admin-session'

interface AdminAuthValue {
  email: string | null
  signIn: (email: string, password: string) => Promise<boolean>
  signOut: () => void
}

const AdminAuthContext = createContext<AdminAuthValue | null>(null)

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY)
    } catch {
      return null
    }
  })

  const signIn = useCallback(async (inputEmail: string, password: string) => {
    await new Promise((r) => setTimeout(r, 450))
    const ok = inputEmail.trim().toLowerCase() === DEMO_ADMIN.email && password === DEMO_ADMIN.password
    if (ok) {
      try {
        sessionStorage.setItem(SESSION_KEY, DEMO_ADMIN.email)
      } catch {
        // ignore
      }
      setEmail(DEMO_ADMIN.email)
    }
    return ok
  }, [])

  const signOut = useCallback(() => {
    try {
      sessionStorage.removeItem(SESSION_KEY)
    } catch {
      // ignore
    }
    setEmail(null)
  }, [])

  const value = useMemo(() => ({ email, signIn, signOut }), [email, signIn, signOut])
  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}

export function useAdminAuth(): AdminAuthValue {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider')
  return ctx
}
