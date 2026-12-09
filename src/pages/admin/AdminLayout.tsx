import { Suspense, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ExternalLink, Files, Flag, FolderTree, LayoutDashboard, LogOut, Menu, ShieldAlert, Upload } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import Logo from '@/components/common/Logo'
import LanguageSelect from '@/components/layout/LanguageSelect'
import ThemeToggle from '@/components/layout/ThemeToggle'
import CatalogGate from '@/components/common/CatalogGate'
import { useAdminAuth } from '@/admin/AdminAuth'
import { useCatalog } from '@/data/CatalogProvider'
import { cn } from '@/lib/utils'

function AdminSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-6">
      <Skeleton className="h-8 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </div>
  )
}

export default function AdminLayout() {
  const { t } = useTranslation()
  const location = useLocation()
  const { email, signOut } = useAdminAuth()
  const { data } = useCatalog()
  const [menuOpen, setMenuOpen] = useState(false)

  if (!email) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />

  const openReports = data.reports.filter((r) => r.status === 'open').length
  const nav = [
    { to: '/admin', label: t('admin.nav.overview'), icon: LayoutDashboard },
    { to: '/admin/documents', label: t('admin.nav.documents'), icon: Files },
    { to: '/admin/documents/new', label: t('admin.nav.upload'), icon: Upload },
    { to: '/admin/catalog', label: t('admin.nav.catalog'), icon: FolderTree },
    { to: '/admin/reports', label: t('admin.nav.reports'), icon: Flag, badge: openReports },
  ]

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b px-5">
        <Logo to="/admin" />
        <Badge variant="muted">{t('admin.badge')}</Badge>
      </div>
      <nav aria-label={t('admin.nav.label')} className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-0.5">
          {nav.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
                    isActive ? 'bg-accent text-foreground' : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                  )
                }
              >
                <item.icon className="size-4" aria-hidden />
                <span className="flex-1">{item.label}</span>
                {item.badge ? (
                  <span className="min-w-5 rounded-full bg-primary px-1.5 text-center text-[11px] font-semibold leading-5 text-primary-foreground tabular" aria-label={t('admin.nav.openReports', { count: item.badge })}>
                    {item.badge}
                  </span>
                ) : null}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="space-y-1 border-t p-3">
        <div className="mb-2 rounded-lg border border-warning/25 bg-warning-soft/60 p-3 text-xs text-foreground/80">
          <p className="flex items-center gap-1.5 font-medium text-foreground">
            <ShieldAlert className="size-3.5 text-warning" aria-hidden />
            {t('admin.prototype.title')}
          </p>
          <p className="mt-1 text-pretty">{t('admin.prototype.body')}</p>
        </div>
        <Link to="/" className="flex h-10 items-center gap-3 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground">
          <ExternalLink className="size-4" aria-hidden />
          {t('admin.viewSite')}
        </Link>
        <button type="button" onClick={signOut} className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground">
          <LogOut className="size-4 rtl:rotate-180" aria-hidden />
          {t('admin.signOut')}
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-muted/30 lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh border-e bg-background lg:block">{sidebar}</aside>
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur-md sm:px-6">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="-ms-2 lg:hidden" aria-label={t('nav.openMenu')}>
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="start" hideClose>
              <SheetTitle className="sr-only">{t('admin.nav.label')}</SheetTitle>
              <SheetDescription className="sr-only">{t('nav.menuDescription')}</SheetDescription>
              {sidebar}
            </SheetContent>
          </Sheet>
          <div className="lg:hidden">
            <Logo to="/admin" />
          </div>
          <div className="ms-auto flex items-center gap-1">
            <span className="me-2 hidden text-sm text-muted-foreground md:inline">{email}</span>
            <LanguageSelect />
            <ThemeToggle />
          </div>
        </header>
        <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl">
            <CatalogGate fallback={<AdminSkeleton />}>
              <Suspense fallback={<AdminSkeleton />}>
                <Outlet />
              </Suspense>
            </CatalogGate>
          </div>
        </main>
      </div>
    </div>
  )
}
