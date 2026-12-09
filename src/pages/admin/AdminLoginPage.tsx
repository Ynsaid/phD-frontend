import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, KeyRound, LoaderCircle, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import Logo from '@/components/common/Logo'
import LanguageSelect from '@/components/layout/LanguageSelect'
import ThemeToggle from '@/components/layout/ThemeToggle'
import { DEMO_ADMIN, useAdminAuth } from '@/admin/AdminAuth'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export default function AdminLoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { email: session, signIn } = useAdminAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const from = (location.state as { from?: string } | null)?.from ?? '/admin'
  useDocumentTitle(t('admin.login.title'))

  if (session) return <Navigate to={from} replace />

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError(t('admin.login.missing'))
      return
    }
    setPending(true)
    setError(null)
    const ok = await signIn(email, password)
    setPending(false)
    if (ok) navigate(from, { replace: true })
    else setError(t('admin.login.invalid'))
  }

  return (
    <div className="flex min-h-dvh flex-col bg-muted/30">
      <header className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-1">
          <LanguageSelect />
          <ThemeToggle />
        </div>
      </header>
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="rounded-xl border bg-card p-6 shadow-sm sm:p-8">
            <span className="flex size-10 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <KeyRound className="size-5" aria-hidden />
            </span>
            <h1 className="mt-5 text-xl font-semibold">{t('admin.login.title')}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t('admin.login.subtitle')}</p>
            <form onSubmit={submit} noValidate className="mt-6 grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="admin-email">{t('admin.login.email')}</Label>
                <Input id="admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="admin-password">{t('admin.login.password')}</Label>
                <Input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} />
              </div>
              {error && (
                <p role="alert" className="text-sm text-danger">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={pending} className="mt-1">
                {pending && <LoaderCircle className="animate-spin" />}
                {t('admin.login.submit')}
              </Button>
            </form>
            <div className="mt-6 rounded-lg border border-warning/25 bg-warning-soft/60 p-3.5 text-xs">
              <p className="flex items-center gap-1.5 font-medium">
                <ShieldAlert className="size-3.5 text-warning" aria-hidden />
                {t('admin.login.demoTitle')}
              </p>
              <p className="mt-1.5 text-foreground/80">{t('admin.login.demoBody')}</p>
              <p className="mt-2 font-mono text-[11px]" dir="ltr">
                {DEMO_ADMIN.email} · {DEMO_ADMIN.password}
              </p>
              <Button
                variant="link"
                size="xs"
                className="mt-1 px-0"
                onClick={() => {
                  setEmail(DEMO_ADMIN.email)
                  setPassword(DEMO_ADMIN.password)
                  setError(null)
                }}
              >
                {t('admin.login.useDemo')}
              </Button>
            </div>
          </div>
          <Link to="/" className="mx-auto mt-6 flex w-fit items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
            {t('admin.login.back')}
          </Link>
        </div>
      </main>
    </div>
  )
}
