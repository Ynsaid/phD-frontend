import { DocumentStats, DocumentSort, useDocumentListPresentation } from '@/admin/AdminDocumentsControls'
import type { AdminExamSort } from '@/api/types'
import { BulkPublishPanel, useBulkPublishDrafts } from "@/admin/BulkPublishDrafts"
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Plus, RefreshCw, FileQuestion, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useAdminAuth } from '@/admin/AdminAuth'
import { useDocumentCopy, documentError } from '@/admin/documents-copy'
import { useAdminDocuments, useAdminDocumentMutation } from '@/hooks/queries/useAdminDocuments'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { ApiAdminExam, ApiExamStatus } from '@/api/types'
import type { ExamAction } from '@/api/admin-documents.api'

const statuses: ApiExamStatus[] = ['DRAFT', 'PUBLISHED', 'ARCHIVED']

type PendingAction = { exam: ApiAdminExam; action: ExamAction }

export default function AdminDocumentsPage() {
  const { t } = useTranslation()
  const c = useDocumentCopy()
  const { pending } = useAdminAuth()
  const [status, setStatus] = useState<ApiExamStatus | ''>('')
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<AdminExamSort>('NEWEST')
  const presentation = useDocumentListPresentation()
  const [message, setMessage] = useState('')
  const [confirm, setConfirm] = useState<PendingAction | null>(null)
  const lock = useRef(false)
  const query = useAdminDocuments({ status: status || undefined, page, limit: 20, sort })
  const mutation = useAdminDocumentMutation()
  const bulk = useBulkPublishDrafts({
    lock,
    blocked: mutation.isPending || !!pending,
    onStart: () => { setMessage(''); mutation.reset() },
    onFinish: () => setPage(1),
  })
  const busy = mutation.isPending || !!pending || bulk.isBusy
  useDocumentTitle(c.title)

  function requestAction(exam: ApiAdminExam, action: ExamAction) {
    if (lock.current || busy) return
    setMessage('')
    mutation.reset()
    setConfirm({ exam, action })
  }

  async function applyAction(exam: ApiAdminExam, action: ExamAction) {
    lock.current = true
    setMessage('')
    mutation.reset()
    try {
      await mutation.mutateAsync({ kind: 'action', id: exam.id, action })
      setMessage(c.success)
      if ((action === 'delete' || status !== '') && query.data?.data.length === 1 && page > 1) {
        setPage((p) => p - 1)
      }
    } catch {
      /* mutation.error is rendered below */
    } finally {
      lock.current = false
      setConfirm(null)
    }
  }

  const confirmText = (target: PendingAction) =>
    target.action === 'delete'
      ? c.confirmDelete
      : c.confirm + ' — ' + c[target.action] + ': ' + target.exam.title

  function actions(exam: ApiAdminExam) {
    const hasPdf = exam.files.some((file) => file.kind === 'EXAM')

    const actionButton = (action: ExamAction, disabled = false) => (
      <Button
        key={action}
        type="button"
        size="sm"
        variant={action === 'delete' ? 'destructive' : 'outline'}
        disabled={busy || disabled}
        onClick={() => requestAction(exam, action)}
      >
        {c[action]}
      </Button>
    )

    return (
      <div className="flex flex-wrap items-center gap-2">
        {exam.status === 'DRAFT' && (
          <>
            {!busy && (
              <Button size="sm" variant="outline" asChild>
                <Link to={`/admin/documents/${encodeURIComponent(exam.id)}/edit`}>{c.edit}</Link>
              </Button>
            )}
            {actionButton('publish', !hasPdf)}
            {actionButton('archive')}
            {!hasPdf && <span className="text-xs text-muted-foreground">{c.missingPdf}</span>}
          </>
        )}

        {exam.status === 'PUBLISHED' && (
          <>
            {actionButton('unpublish')}
            {actionButton('archive')}
          </>
        )}

        {exam.status === 'ARCHIVED' && (
          <>
            {actionButton('restore')}
            {actionButton('delete')}
          </>
        )}
      </div>
    )
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{c.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{c.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" disabled={busy || query.isPending} onClick={() => void bulk.run()}>
          {bulk.isBusy && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
          {bulk.text.button}
        </Button>
        {!busy && (
          <Button asChild>
            <Link to="/admin/documents/new">
              <Plus />
              {c.create}
            </Link>
          </Button>
        )}
      </div>
      </header>
    <BulkPublishPanel bulk={bulk} />

      <DocumentStats counts={query.data?.counts} active={status} disabled={busy}
      onSelect={next => { setStatus(next); setPage(1); setMessage(''); mutation.reset() }} />
    <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm" htmlFor="document-filter">
          {c.selectStatus}
        </label>
        <select
          id="document-filter"
          className="h-10 rounded-md border bg-background px-3 text-sm"
          value={status}
          disabled={busy}
          onChange={(e) => {
            setStatus(e.target.value as ApiExamStatus | '')
            setPage(1)
            setMessage('')
            mutation.reset()
          }}
        >
          <option value="">{c.all}</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {c[s]}
            </option>
          ))}
        </select>
        <Button variant="outline" disabled={query.isFetching || busy} onClick={() => void query.refetch()}>
          <RefreshCw />
          {c.refresh}
        </Button>
        {mutation.isPending && <LoaderCircle className="size-4 animate-spin" />}
      <DocumentSort value={sort} disabled={busy}
        onChange={next => { setSort(next); setPage(1); setMessage(''); mutation.reset() }} />
    </div>

      {message && <p role="status" className="rounded-lg border p-3 text-sm">{message}</p>}
      {mutation.isError && (
        <p role="alert" className="rounded-lg border border-red-500/30 p-3 text-sm">
          {documentError(mutation.error, c)}
        </p>
      )}

      {query.isPending || pending === 'signingOut' ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : query.isError || !query.data ? (
        <div role="alert" className="rounded-xl border p-5">
          <p>{documentError(query.error, c)}</p>
          <Button className="mt-3" variant="outline" onClick={() => void query.refetch()}>
            {t('common.retry')}
          </Button>
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border bg-card">
            {query.data.data.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <FileQuestion className="mx-auto size-8" />
                <p className="mt-3">{c.noData}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1050px] text-sm">
                  <thead className="border-b bg-muted/30">
                    <tr>
                      {[c.titleLabel,c.university,c.year,presentation.labels.added,c.files,presentation.labels.downloads,c.selectStatus,c.actions].map((x) => (
                        <th key={x} scope="col" className="px-4 py-3 text-start text-xs">
                          {x}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {query.data.data.map((exam) => (
                      <tr key={exam.id}>
                        <td className="max-w-[280px] px-4 py-3">
                          <p className="break-words font-medium">{exam.title}</p>
                          <p className="text-xs text-muted-foreground">{exam.subject.name}</p>
                        </td>
                        <td className="px-4 py-3">{exam.university.name}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {exam.academicYearStart}–{exam.academicYearStart + 1}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{presentation.date(exam.createdAt)}</td>
              <td className="px-4 py-3">{exam.files.length}</td>
              <td className="px-4 py-3 tabular-nums" title={presentation.labels.downloadHint}>{presentation.number(exam.downloadCount)}</td>
                        <td className="px-4 py-3">
                          <Badge variant={exam.status === 'PUBLISHED' ? 'brand' : 'muted'}>
                            {c[exam.status]}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">{actions(exam)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-3" aria-label={c.page}>
            <Button variant="outline" disabled={busy || page <= 1} onClick={() => setPage((p) => p - 1)}>
              {c.previous}
            </Button>
            <span className="text-sm">
              {page} / {Math.max(1, query.data.pagination.totalPages)}
            </span>
            <Button
              variant="outline"
              disabled={busy || !query.data.pagination.hasNextPage || page >= 1000}
              onClick={() => setPage((p) => p + 1)}
            >
              {c.next}
            </Button>
          </nav>
        </>
      )}

      <ConfirmDialog
        open={!!confirm}
        title={confirm ? c[confirm.action] : ''}
        description={confirm ? confirmText(confirm) : undefined}
        confirmLabel={confirm ? c[confirm.action] : ''}
        
        destructive={confirm?.action === 'delete'}
        busy={mutation.isPending}
        onCancel={() => setConfirm(null)}
        onConfirm={() => { if (confirm) void applyAction(confirm.exam, confirm.action) }}
      />
    </section>
  )
}