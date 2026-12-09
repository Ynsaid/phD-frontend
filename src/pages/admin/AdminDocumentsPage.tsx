import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CircleCheck, FileSearch, Pencil, Search, Trash2, TriangleAlert, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import EmptyState from '@/components/common/EmptyState'
import ConfirmDelete from '@/admin/ConfirmDelete'
import { useCatalog } from '@/data/CatalogProvider'
import type { ExamPaper } from '@/data/types'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang, useLocalize } from '@/hooks/useLocale'
import { formatAcademicYear, formatDate } from '@/lib/format'
import { normalize, tokenize } from '@/lib/text'
import { cn } from '@/lib/utils'
import AdminPageHeader from './AdminPageHeader'

const STATUSES = ['all', 'published', 'draft', 'unavailable', 'no-solution'] as const
type StatusFilter = (typeof STATUSES)[number]

export default function AdminDocumentsPage() {
  const { t } = useTranslation()
  const L = useLocalize()
  const lang = useLang()
  const { data, index, setExamPublished, deleteExam } = useCatalog()
  const [params, setParams] = useSearchParams()
  const status = (STATUSES as readonly string[]).includes(params.get('status') ?? '') ? (params.get('status') as StatusFilter) : 'all'
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(25)
  const [toDelete, setToDelete] = useState<ExamPaper | null>(null)
  useDocumentTitle(t('admin.nav.documents'))

  const matches = (exam: ExamPaper, s: StatusFilter) =>
    s === 'all' ||
    (s === 'published' && exam.published) ||
    (s === 'draft' && !exam.published) ||
    (s === 'unavailable' && !exam.fileAvailable) ||
    (s === 'no-solution' && !exam.hasSolution)

  const tokens = useMemo(() => tokenize(query), [query])
  const rows = useMemo(
    () =>
      data.exams
        .filter((exam) => matches(exam, status))
        .filter((exam) => {
          if (!tokens.length) return true
          const subject = index.subjectById.get(exam.subjectId)
          const uni = index.uniById.get(exam.universityId)
          const haystack = normalize([exam.title, ...(subject ? Object.values(subject.name) : []), ...(uni ? [...Object.values(uni.shortName), ...Object.values(uni.name)] : []), String(exam.year)].join(' '))
          return tokens.every((tok) => haystack.includes(tok))
        })
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.exams, index, status, tokens],
  )

  async function togglePublish(exam: ExamPaper, published: boolean) {
    await setExamPublished(exam.id, published)
    toast.success(published ? t('admin.documents.publishedToast') : t('admin.documents.unpublishedToast'), { description: exam.title })
  }

  async function confirmDelete() {
    if (!toDelete) return
    const title = toDelete.title
    await deleteExam(toDelete.id)
    toast.success(t('admin.documents.deletedToast'), { description: title })
    setToDelete(null)
  }

  const statusLabel = (exam: ExamPaper) => (exam.published ? t('admin.status.published') : t('admin.status.draft'))

  return (
    <>
      <AdminPageHeader
        title={t('admin.documents.title')}
        description={t('admin.documents.description')}
        actions={
          <Button asChild>
            <Link to="/admin/documents/new">
              <Upload />
              {t('admin.nav.upload')}
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1" role="group" aria-label={t('admin.documents.filterLabel')}>
          {STATUSES.map((s) => {
            const count = data.exams.filter((e) => matches(e, s)).length
            return (
              <button
                key={s}
                type="button"
                aria-pressed={status === s}
                onClick={() => {
                  setLimit(25)
                  setParams(s === 'all' ? {} : { status: s }, { replace: true })
                }}
                className={cn(
                  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors',
                  status === s ? 'border-foreground/15 bg-background text-foreground shadow-xs' : 'border-transparent text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                {t(`admin.documents.filters.${s}`)}
                <span className="text-xs text-muted-foreground tabular">{count}</span>
              </button>
            )
          })}
        </div>
        <div className="relative lg:w-72">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('admin.documents.search')} aria-label={t('admin.documents.search')} className="ps-9" />
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState className="mt-5" icon={FileSearch} title={t('admin.documents.empty.title')} description={t('admin.documents.empty.body')} />
      ) : (
        <>
          <div className="mt-5 hidden overflow-hidden rounded-xl border bg-card md:block">
            <table className="w-full text-sm">
              <caption className="sr-only">{t('admin.documents.title')}</caption>
              <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t('admin.documents.columns.document')}</th>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t('admin.documents.columns.university')}</th>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t('admin.documents.columns.year')}</th>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t('admin.documents.columns.solution')}</th>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t('admin.documents.columns.status')}</th>
                  <th scope="col" className="px-4 py-3 text-end font-medium">
                    <span className="sr-only">{t('admin.documents.columns.actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.slice(0, limit).map((exam) => {
                  const subject = index.subjectById.get(exam.subjectId)
                  const spec = subject ? index.specById.get(subject.specializationId) : undefined
                  return (
                    <tr key={exam.id} className="transition-colors hover:bg-muted/30">
                      <td className="max-w-[380px] px-4 py-3">
                        <p className="line-clamp-1 font-medium" dir="auto" lang={exam.language} title={exam.title}>
                          {exam.title}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                          {!exam.fileAvailable && <TriangleAlert className="size-3.5 shrink-0 text-warning" aria-label={t('exam.fileUnavailable')} />}
                          {L(subject?.name)} · {L(spec?.name)} · {t('admin.documents.updated', { date: formatDate(exam.updatedAt, lang) })}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{L(index.uniById.get(exam.universityId)?.shortName)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground tabular">{formatAcademicYear(exam.year)}</td>
                      <td className="px-4 py-3">
                        {exam.hasSolution ? <CircleCheck className="size-4 text-success" aria-label={t('common.yes')} /> : <span className="text-muted-foreground" aria-label={t('common.no')}>—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Switch checked={exam.published} onCheckedChange={(v) => void togglePublish(exam, v)} aria-label={t('admin.documents.togglePublish', { title: exam.title })} />
                          <span className={cn('text-xs font-medium', exam.published ? 'text-success' : 'text-muted-foreground')}>{statusLabel(exam)}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-end">
                        <Button asChild variant="ghost" size="icon-sm">
                          <Link to={`/admin/documents/${exam.id}/edit`} aria-label={t('admin.documents.edit', { title: exam.title })} title={t('common.edit')}>
                            <Pencil />
                          </Link>
                        </Button>
                        <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-danger" onClick={() => setToDelete(exam)} aria-label={t('admin.documents.delete', { title: exam.title })} title={t('common.delete')}>
                          <Trash2 />
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <ul className="mt-5 grid gap-3 md:hidden">
            {rows.slice(0, limit).map((exam) => {
              const subject = index.subjectById.get(exam.subjectId)
              return (
                <li key={exam.id} className="rounded-xl border bg-card p-4">
                  <p className="font-medium leading-snug" dir="auto" lang={exam.language}>
                    {exam.title}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {L(subject?.name)} · {L(index.uniById.get(exam.universityId)?.shortName)} · {formatAcademicYear(exam.year)}
                  </p>
                  <div className="mt-3 flex items-center gap-2.5">
                    <Switch checked={exam.published} onCheckedChange={(v) => void togglePublish(exam, v)} aria-label={t('admin.documents.togglePublish', { title: exam.title })} />
                    <span className="text-xs font-medium">{statusLabel(exam)}</span>
                    <div className="ms-auto flex gap-1">
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/admin/documents/${exam.id}/edit`}>
                          <Pencil />
                          {t('common.edit')}
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => setToDelete(exam)} aria-label={t('admin.documents.delete', { title: exam.title })}>
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          <div className="mt-5 flex flex-col items-center gap-2">
            <p className="text-sm text-muted-foreground">{t('explorer.showing', { shown: Math.min(limit, rows.length), total: rows.length })}</p>
            {rows.length > limit && (
              <Button variant="outline" onClick={() => setLimit((l) => l + 25)}>
                {t('explorer.showMore')}
              </Button>
            )}
          </div>
        </>
      )}

      <ConfirmDelete
        open={!!toDelete}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={t('admin.documents.deleteConfirm.title')}
        description={t('admin.documents.deleteConfirm.body', { title: toDelete?.title ?? '' })}
        onConfirm={() => void confirmDelete()}
      />
    </>
  )
}
