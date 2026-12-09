import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowRight, ChartColumn, FileCheck2, FilePen, Files, Flag, Download, RotateCcw, TriangleAlert, Upload, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useCatalog } from '@/data/CatalogProvider'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang, useLocalize } from '@/hooks/useLocale'
import { formatDate, formatNumber } from '@/lib/format'
import AdminPageHeader from './AdminPageHeader'

export default function AdminOverviewPage() {
  const { t } = useTranslation()
  const L = useLocalize()
  const lang = useLang()
  const { data, index, downloadStats, resetSampleData } = useCatalog()
  const [confirmReset, setConfirmReset] = useState(false)
  useDocumentTitle(t('admin.nav.overview'))

  const published = data.exams.filter((e) => e.published).length
  const drafts = data.exams.length - published
  const openReports = data.reports.filter((r) => r.status === 'open')
  const totalDownloads = Object.values(downloadStats).reduce((sum, n) => sum + n, 0)

  const topDocuments = Object.entries(downloadStats)
    .map(([id, count]) => ({ exam: index.examById.get(id), count }))
    .filter((x) => x.exam)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
  const bySpec = data.specializations
    .map((spec) => ({
      spec,
      count: data.exams.filter((e) => index.subjectById.get(e.subjectId)?.specializationId === spec.id).reduce((sum, e) => sum + (downloadStats[e.id] ?? 0), 0),
    }))
    .sort((a, b) => b.count - a.count)
  const maxTop = Math.max(1, ...topDocuments.map((d) => d.count))
  const maxSpec = Math.max(1, ...bySpec.map((d) => d.count))

  const health = [
    { icon: TriangleAlert, label: t('admin.overview.health.unavailable'), count: data.exams.filter((e) => !e.fileAvailable).length, to: '/admin/documents?status=unavailable' },
    { icon: FileCheck2, label: t('admin.overview.health.noSolution'), count: data.exams.filter((e) => !e.hasSolution).length, to: '/admin/documents?status=no-solution' },
    { icon: FilePen, label: t('admin.overview.health.drafts'), count: drafts, to: '/admin/documents?status=draft' },
    { icon: Files, label: t('admin.overview.health.emptySubjects'), count: data.subjects.filter((s) => !(index.examsBySubject.get(s.id)?.length ?? 0)).length, to: '/admin/catalog' },
  ]

  const stats: Array<{ icon: LucideIcon; label: string; value: number; to: string; hint: string }> = [
    { icon: Files, label: t('admin.overview.stats.published'), value: published, to: '/admin/documents?status=published', hint: t('admin.overview.stats.publishedHint', { count: data.exams.length }) },
    { icon: FilePen, label: t('admin.overview.stats.drafts'), value: drafts, to: '/admin/documents?status=draft', hint: t('admin.overview.stats.draftsHint') },
    { icon: Flag, label: t('admin.overview.stats.reports'), value: openReports.length, to: '/admin/reports', hint: t('admin.overview.stats.reportsHint') },
    { icon: Download, label: t('admin.overview.stats.downloads'), value: totalDownloads, to: '#downloads', hint: t('admin.overview.stats.downloadsHint') },
  ]

  return (
    <>
      <AdminPageHeader
        title={t('admin.overview.title')}
        description={t('admin.overview.description')}
        actions={
          <>
            <Button variant="ghost" onClick={() => setConfirmReset(true)}>
              <RotateCcw />
              {t('admin.overview.reset')}
            </Button>
            <Button asChild>
              <Link to="/admin/documents/new">
                <Upload />
                {t('admin.nav.upload')}
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} to={stat.to} className="group rounded-xl border bg-card p-5 transition-[border-color,box-shadow] hover:border-foreground/15 hover:shadow-sm">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              {stat.label}
              <stat.icon className="size-4" aria-hidden />
            </div>
            <p className="mt-2 text-3xl font-semibold tabular ltr:tracking-tight">{formatNumber(stat.value, lang)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section id="downloads" aria-labelledby="downloads-title" className="scroll-mt-24 rounded-xl border bg-card">
          <div className="border-b px-5 py-4">
            <h2 id="downloads-title" className="font-semibold">
              {t('admin.overview.downloads.title')}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">{t('admin.overview.downloads.note')}</p>
          </div>
          {totalDownloads === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <span className="flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <ChartColumn className="size-5" aria-hidden />
              </span>
              <p className="mt-3 font-medium">{t('admin.overview.downloads.emptyTitle')}</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">{t('admin.overview.downloads.emptyBody')}</p>
            </div>
          ) : (
            <div className="grid gap-8 p-5 md:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground">{t('admin.overview.downloads.topDocuments')}</h3>
                <ol className="mt-3 space-y-3">
                  {topDocuments.map(({ exam, count }) => (
                    <li key={exam!.id}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="truncate" dir="auto" lang={exam!.language} title={exam!.title}>
                          {exam!.title}
                        </span>
                        <span className="shrink-0 font-medium tabular">{count}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${(count / maxTop) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground">{t('admin.overview.downloads.bySpecialization')}</h3>
                <ol className="mt-3 space-y-3">
                  {bySpec.map(({ spec, count }) => (
                    <li key={spec.id}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="truncate">{L(spec.name)}</span>
                        <span className="shrink-0 font-medium tabular">{count}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                        <div className="h-full rounded-full bg-brand/70" style={{ width: `${(count / maxSpec) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section aria-labelledby="health-title" className="rounded-xl border bg-card">
            <h2 id="health-title" className="border-b px-5 py-4 font-semibold">
              {t('admin.overview.health.title')}
            </h2>
            <ul className="divide-y">
              {health.map((item) => (
                <li key={item.label}>
                  <Link to={item.to} className="flex min-h-12 items-center gap-3 px-5 py-3 text-sm transition-colors hover:bg-accent/50">
                    <item.icon className="size-4 text-muted-foreground" aria-hidden />
                    <span className="flex-1">{item.label}</span>
                    <span className="font-medium tabular">{item.count}</span>
                    <ArrowRight className="size-4 text-muted-foreground rtl:rotate-180" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="reports-title" className="rounded-xl border bg-card">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <h2 id="reports-title" className="font-semibold">
                {t('admin.overview.recentReports')}
              </h2>
              <Link to="/admin/reports" className="text-sm font-medium text-brand hover:underline">
                {t('common.viewAll')}
              </Link>
            </div>
            {openReports.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t('admin.reports.empty.open')}</p>
            ) : (
              <ul className="divide-y">
                {openReports.slice(0, 3).map((report) => {
                  const exam = index.examById.get(report.examId)
                  return (
                    <li key={report.id} className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <Badge variant="warning">{t(`report.reasons.${report.reason}`)}</Badge>
                        <span className="ms-auto text-xs text-muted-foreground">{formatDate(report.createdAt, lang)}</span>
                      </div>
                      <p className="mt-2 truncate text-sm" dir="auto">
                        {exam?.title ?? t('admin.reports.deletedExam')}
                      </p>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('admin.overview.resetConfirm.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('admin.overview.resetConfirm.body')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                void resetSampleData().then(() => {
                  toast.success(t('admin.overview.resetConfirm.done'))
                })
              }
            >
              {t('admin.overview.resetConfirm.action')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
