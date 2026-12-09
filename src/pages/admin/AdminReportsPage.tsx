import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Check, Inbox, Mail, Pencil, Trash2, Undo2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/common/EmptyState'
import ConfirmDelete from '@/admin/ConfirmDelete'
import { useCatalog } from '@/data/CatalogProvider'
import type { IssueReport } from '@/data/types'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang } from '@/hooks/useLocale'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import AdminPageHeader from './AdminPageHeader'

const FILTERS = ['open', 'resolved', 'all'] as const
type Filter = (typeof FILTERS)[number]

export default function AdminReportsPage() {
  const { t } = useTranslation()
  const lang = useLang()
  const { data, index, setReportStatus, deleteReport } = useCatalog()
  const [filter, setFilter] = useState<Filter>('open')
  const [toDelete, setToDelete] = useState<IssueReport | null>(null)
  useDocumentTitle(t('admin.nav.reports'))

  const reports = data.reports.filter((r) => filter === 'all' || r.status === filter).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  async function toggle(report: IssueReport) {
    const next = report.status === 'open' ? 'resolved' : 'open'
    await setReportStatus(report.id, next)
    toast.success(next === 'resolved' ? t('admin.reports.resolvedToast') : t('admin.reports.reopenedToast'))
  }

  return (
    <>
      <AdminPageHeader title={t('admin.reports.title')} description={t('admin.reports.description')} />
      <div className="flex gap-1" role="group" aria-label={t('admin.reports.filterLabel')}>
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors',
              filter === f ? 'border-foreground/15 bg-background text-foreground shadow-xs' : 'border-transparent text-muted-foreground hover:bg-accent hover:text-foreground',
            )}
          >
            {t(`admin.reports.filters.${f}`)}
            <span className="text-xs text-muted-foreground tabular">{data.reports.filter((r) => f === 'all' || r.status === f).length}</span>
          </button>
        ))}
      </div>

      {reports.length === 0 ? (
        <EmptyState className="mt-5" icon={Inbox} title={t(`admin.reports.empty.${filter}`)} description={t('admin.reports.empty.body')} />
      ) : (
        <ul className="mt-5 grid gap-3">
          {reports.map((report) => {
            const exam = index.examById.get(report.examId)
            return (
              <li key={report.id} className="rounded-xl border bg-card p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={report.status === 'open' ? 'warning' : 'success'}>{t(`admin.reports.status.${report.status}`)}</Badge>
                  <Badge variant="outline">{t(`report.reasons.${report.reason}`)}</Badge>
                  <span className="ms-auto text-xs text-muted-foreground">{formatDate(report.createdAt, lang)}</span>
                </div>
                <p className="mt-3 font-medium leading-snug" dir="auto" lang={exam?.language}>
                  {exam?.title ?? t('admin.reports.deletedExam')}
                </p>
                {report.message && <p className="mt-2 text-sm text-muted-foreground text-pretty">{report.message}</p>}
                {report.email && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Mail className="size-3.5" aria-hidden />
                    <a href={`mailto:${report.email}`} className="hover:underline" dir="ltr">
                      {report.email}
                    </a>
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" variant={report.status === 'open' ? 'default' : 'outline'} onClick={() => void toggle(report)}>
                    {report.status === 'open' ? <Check /> : <Undo2 />}
                    {report.status === 'open' ? t('admin.reports.resolve') : t('admin.reports.reopen')}
                  </Button>
                  {exam && (
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/admin/documents/${exam.id}/edit`}>
                        <Pencil />
                        {t('admin.reports.editDocument')}
                      </Link>
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-danger" onClick={() => setToDelete(report)}>
                    <Trash2 />
                    {t('common.delete')}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <ConfirmDelete
        open={!!toDelete}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={t('admin.reports.deleteConfirm.title')}
        description={t('admin.reports.deleteConfirm.body')}
        onConfirm={() => {
          if (!toDelete) return
          void deleteReport(toDelete.id).then(() => toast.success(t('admin.reports.deletedToast')))
          setToDelete(null)
        }}
      />
    </>
  )
}
