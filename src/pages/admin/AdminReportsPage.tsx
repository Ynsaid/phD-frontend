import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Dialog } from 'radix-ui'
import { Flag, LoaderCircle, RefreshCw, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminAuth } from '@/admin/AdminAuth'
import { reportError, useReportsCopy } from '@/admin/reports-copy'
import { reportsApi, reportStatuses, type ApiReport, type ReportStatus } from '@/api/reports.api'
import { reportKeys, useAdminReports } from '@/hooks/queries/useReports'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang } from '@/hooks/useLocale'

type PendingChange = { row: ApiReport; target: ReportStatus }

export default function AdminReportsPage() {
  const c = useReportsCopy()
  const lang = useLang()
  const { admin, status: authStatus, pending } = useAdminAuth()
  const cache = useQueryClient()
  const [status, setStatus] = useState<ReportStatus | ''>('OPEN')
  const [examId, setExamId] = useState<string | undefined>()
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState(false)
  const [stale, setStale] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState<PendingChange | null>(null)
  const lock = useRef(false)
  useDocumentTitle(c.title)
  const query = useAdminReports({ status: status || undefined, examId, page, limit: 20 })
  const data = query.data
  const totalPages = Math.max(1, data?.pagination.totalPages ?? 1)
  const allowed = authStatus === 'authenticated' && !!admin && !pending

  useEffect(() => {
    if (!busy && query.isSuccess && page > totalPages) setPage(totalPages)
  }, [busy, query.isSuccess, page, totalPages])

  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' })
  const format = (value: string | null) =>
    value && !Number.isNaN(Date.parse(value)) ? date.format(new Date(value)) : '—'
  const disabled = busy || stale || !allowed || query.isFetching || query.isError
  const actionLabel = (target: ReportStatus) =>
    target === 'OPEN' ? c.reopen : target === 'RESOLVED' ? c.resolve : c.dismiss

  async function refresh() {
    await cache.invalidateQueries(
      { queryKey: reportKeys.root(admin?.id ?? null) },
      { throwOnError: true },
    )
  }

  function requestChange(row: ApiReport, target: ReportStatus) {
    if (disabled || lock.current || row.status === target) return
    setError('')
    setMessage('')
    setConfirm({ row, target })
  }

  async function applyChange(row: ApiReport, target: ReportStatus) {
    lock.current = true
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await reportsApi.updateStatus(row.id, target, row.status)
      setMessage(c.saved)
    } catch (err) {
      setError(reportError(err, c))
    } finally {
      try {
        await refresh()
        setStale(false)
      } catch {
        setStale(true)
        setError(c.refreshFailed)
      }
      lock.current = false
      setBusy(false)
    }
  }

  async function reload() {
    if (!allowed || lock.current) return
    lock.current = true
    setBusy(true)
    setMessage('')
    setError('')
    try {
      await refresh()
      setStale(false)
    } catch {
      setStale(true)
      setError(c.refreshFailed)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  function changeFilter(nextStatus: ReportStatus | '', nextExam?: string) {
    setStatus(nextStatus)
    setExamId(nextExam)
    setPage(1)
    setError('')
    setMessage('')
  }

  return (
    <section className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{c.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{c.subtitle}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={busy || query.isFetching || !allowed}
          onClick={() => void reload()}
        >
          {busy || query.isFetching ? <LoaderCircle className="animate-spin" /> : <RefreshCw />}
          {c.refresh}
        </Button>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="report-status-filter" className="text-sm">
          {c.status}
        </label>
        <select
          id="report-status-filter"
          value={status}
          disabled={busy || !allowed}
          onChange={(e) => changeFilter(e.target.value as ReportStatus | '', examId)}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">{c.all}</option>
          {reportStatuses.map((s) => (
            <option key={s} value={s}>
              {c[s]}
            </option>
          ))}
        </select>
        {examId && (
          <Button variant="outline" disabled={busy} onClick={() => changeFilter(status)}>
            {c.clearExam}
          </Button>
        )}
      </div>

      {message && (
        <p role="status" className="rounded-lg border p-3 text-sm text-green-600 dark:text-green-400">
          {message}
        </p>
      )}
      {error && <p role="alert" className="rounded-lg border border-red-500/30 p-3 text-sm">{error}</p>}

      {query.isPending || pending === 'signingOut' ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : query.isError || !data ? (
        <div role="alert" className="space-y-3 rounded-xl border p-5">
          <p>{reportError(query.error, c)}</p>
          <Button variant="outline" disabled={busy || !allowed} onClick={() => void reload()}>
            {c.retry}
          </Button>
        </div>
      ) : (
        <>
          {data.data.length === 0 ? (
            <div className="rounded-xl border bg-card p-10 text-center text-muted-foreground">
              <Flag className="mx-auto size-8" />
              <p className="mt-3 text-sm">{c.empty}</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {data.data.map((row) => (
                <li key={row.id} className="space-y-3 rounded-xl border bg-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">{c.exam}</p>
                      <h2 className="break-words font-semibold">{row.exam.title}</h2>
                    </div>
                    <Badge variant={row.status === 'OPEN' ? 'brand' : 'muted'}>{c[row.status]}</Badge>
                  </div>
                  <p className="text-sm font-medium">
                    {c.reason}: {c[row.reason]}
                  </p>
                  <p className="whitespace-pre-wrap break-all rounded-md bg-muted/30 p-3 text-sm">
                    {row.message || c.noMessage}
                  </p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {c.created}: {format(row.createdAt)}
                    </span>
                    <span>
                      {c.reviewed}: {format(row.reviewedAt)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                    {reportStatuses
                      .filter((target) => target !== row.status)
                      .map((target) => (
                        <Button
                          key={target}
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={disabled}
                          onClick={() => requestChange(row, target)}
                        >
                          {actionLabel(target)}
                        </Button>
                      ))}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busy || examId === row.examId}
                      onClick={() => changeFilter(status, row.examId)}
                    >
                      {c.filterExam}
                    </Button>
                    {row.exam.status === 'PUBLISHED' ? (
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={'/exams/' + encodeURIComponent(row.examId)}>
                          <ExternalLink />
                          {c.publicPage}
                        </Link>
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">{c.unpublished}</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="outline" disabled={busy || page <= 1} onClick={() => setPage((p) => p - 1)}>
              {c.previous}
            </Button>
            <span className="text-sm text-muted-foreground">
              {c.page} {page} / {totalPages} · {data.pagination.total}
            </span>
            <Button
              variant="outline"
              disabled={busy || !data.pagination.hasNextPage || page >= 100000}
              onClick={() => setPage((p) => p + 1)}
            >
              {c.next}
            </Button>
          </div>
        </>
      )}

      <ChangeStatusDialog
        change={confirm}
        busy={busy}
        labels={{
          title: c.title,
          exam: c.exam,
          reason: c.reason,
          cancel: c.previous === '' ? 'إلغاء' : 'إلغاء',
          confirm: confirm ? actionLabel(confirm.target) : '',
          from: confirm ? c[confirm.row.status] : '',
          to: confirm ? c[confirm.target] : '',
          reasonValue: confirm ? c[confirm.row.reason] : '',
        }}
        onCancel={() => setConfirm(null)}
        onConfirm={(change) => {
          setConfirm(null)
          void applyChange(change.row, change.target)
        }}
      />
    </section>
  )
}

interface ChangeStatusDialogProps {
  change: PendingChange | null
  busy: boolean
  labels: {
    title: string
    exam: string
    reason: string
    cancel: string
    confirm: string
    from: string
    to: string
    reasonValue: string
  }
  onCancel: () => void
  onConfirm: (change: PendingChange) => void
}

function ChangeStatusDialog({ change, busy, labels, onCancel, onConfirm }: ChangeStatusDialogProps) {
  return (
    <Dialog.Root open={!!change} onOpenChange={(open) => !open && onCancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-card p-5 shadow-lg focus:outline-none"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <Dialog.Title className="text-lg font-semibold">{labels.title}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted-foreground">{labels.exam}</Dialog.Description>

          {change && (
            <div className="mt-4 space-y-3 text-sm">
              <p className="break-words font-medium">{change.row.exam.title}</p>
              <p className="text-muted-foreground">
                {labels.reason}: {labels.reasonValue}
              </p>
              <div className="flex items-center gap-2">
                <Badge variant="muted">{labels.from}</Badge>
                <span aria-hidden="true">←</span>
                <Badge variant="brand">{labels.to}</Badge>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
              {labels.cancel}
            </Button>
            <Button
              type="button"
              disabled={busy || !change}
              onClick={() => change && onConfirm(change)}
            >
              {busy && <LoaderCircle className="animate-spin" />}
              {labels.confirm}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}