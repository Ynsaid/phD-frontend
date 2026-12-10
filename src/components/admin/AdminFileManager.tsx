import { useEffect, useRef, useState, type DragEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { FileText, Upload, Trash2, LoaderCircle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAdminAuth } from '@/admin/AdminAuth'
import { useDocumentCopy, documentError } from '@/admin/documents-copy'
import { useFileCopy, type FileCopy } from '@/admin/file-copy'
import { adminFilesApi, MAX_PDF_BYTES, type UploadProgress } from '@/api/admin-files.api'
import { ApiError } from '@/api/client'
import type { ApiAdminExam, ApiExamFile, ApiFileKind } from '@/api/types'

type Job = { type: 'upload'; kind: ApiFileKind } | { type: 'remove'; kind: ApiFileKind }

function basicValid(file: File) {
  return file.size > 0 && file.size <= MAX_PDF_BYTES && /\.pdf$/i.test(file.name)
}

function FileSlot({ kind, existing, disabled, copy, onUpload, onRemove }: {
  kind: ApiFileKind
  existing?: ApiExamFile
  disabled: boolean
  copy: FileCopy
  onUpload: (kind: ApiFileKind, file: File) => void
  onRemove: (file: ApiExamFile) => void
}) {
  const [selected, setSelected] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const title = kind === 'EXAM' ? copy.exam : copy.solution

  function select(files: FileList | null) {
    setError('')
    if (!files?.length) return
    const file = files[0]
    if (files.length !== 1 || !basicValid(file)) {
      setError(copy.invalid)
      setSelected(null)
      return
    }
    setSelected(file)
  }
  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    if (!disabled) select(event.dataTransfer.files)
  }

  return <section className="space-y-3 rounded-lg border p-4">
    <h3 className="font-medium">{title}</h3>
    {existing ? <>
      <div className="flex items-start gap-3 rounded-lg bg-muted/40 p-3">
        <FileText className="size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0">
          <p className="break-all text-sm font-medium">{existing.originalName}</p>
          <p className="mt-1 text-xs text-muted-foreground">{(existing.sizeBytes / 1024 / 1024).toFixed(2)} MiB
            {existing.pageCount !== null && ' · ' + copy.pages + ': ' + existing.pageCount}</p>
        </div>
      </div>
      <Button type="button" size="sm" variant="destructive" disabled={disabled} onClick={() => onRemove(existing)}>
        <Trash2 />{copy.remove}
      </Button>
    </> : <>
      <p className="text-sm text-muted-foreground">{copy.none}</p>
      <div className={`rounded-lg border border-dashed p-4 text-center ${dragging ? 'border-brand bg-muted' : ''}`}
        onDragOver={e => { e.preventDefault(); if (!disabled) setDragging(true) }}
        onDragLeave={() => setDragging(false)} onDrop={drop}>
        <input ref={inputRef} type="file" accept=".pdf,application/pdf" hidden disabled={disabled}
          onChange={e => { select(e.target.files); e.target.value = '' }} />
        <Upload className="mx-auto size-6 text-muted-foreground" />
        <p className="mt-2 text-sm">{copy.drop}</p>
        <p className="mt-1 text-xs text-muted-foreground">{copy.limit}</p>
        <Button type="button" variant="outline" size="sm" className="mt-3" disabled={disabled}
          onClick={() => inputRef.current?.click()}>{copy.choose}</Button>
      </div>
      {selected && <div className="space-y-2">
        <p className="break-all text-sm">{selected.name} · {(selected.size / 1024 / 1024).toFixed(2)} MiB</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={disabled} onClick={() => onUpload(kind,selected)}><Upload />{copy.upload}</Button>
          <Button type="button" variant="outline" disabled={disabled} onClick={() => setSelected(null)}>{copy.clear}</Button>
        </div>
      </div>}
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </>}
  </section>
}

export default function AdminFileManager({ exam, disabled, onBusyChange }: {
  exam: ApiAdminExam
  disabled: boolean
  onBusyChange: (busy: boolean) => void
}) {
  const c = useFileCopy()
  const doc = useDocumentCopy()
  const { admin, status, pending } = useAdminAuth()
  const cache = useQueryClient()
  const [job,setJob] = useState<Job | null>(null)
  const [progress,setProgress] = useState<UploadProgress | null>(null)
  const [message,setMessage] = useState('')
  const [error,setError] = useState('')
  const [needsRefresh,setNeedsRefresh] = useState(false)
  const [refreshing,setRefreshing] = useState(false)
  const lock = useRef(false)
  const controller = useRef<AbortController | null>(null)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false; controller.current?.abort() }
  }, [])

  const allowed = status === 'authenticated' && !!admin && !pending && exam.status === 'DRAFT'
  const blocked = !allowed || disabled || !!job || needsRefresh || refreshing
  const detailKey = ['admin', admin?.id ?? null, 'document', exam.id] as const

  async function refreshFiles() {
    await Promise.all([
      cache.invalidateQueries({ queryKey: ['admin',admin?.id ?? null] }),
      cache.invalidateQueries({ queryKey: ['exams'] }),
      cache.invalidateQueries({ queryKey: ['catalog'] }),
    ])
    const state = cache.getQueryState(detailKey)
    if (state && state.status === 'error') throw new Error('Refresh failed')
  }

  async function run(action: Job, task: () => Promise<unknown>) {
    if (blocked || lock.current) return
    lock.current = true
    onBusyChange(true)
    setJob(action); setProgress(null); setMessage(''); setError('')
    let success = false
    try {
      await task()
      success = true
    } catch (err) {
      if (mounted.current) setError(err instanceof DOMException && err.name === 'AbortError'
        ? c.uncertain : err instanceof ApiError && err.status === 413 ? c.tooLarge
        : documentError(err,doc))
    } finally {
      // A timed-out or cancelled request may have committed on the server.
      try {
        await refreshFiles()
        if (mounted.current) setNeedsRefresh(false)
      } catch {
        if (mounted.current) { setNeedsRefresh(true); setError(c.refreshFailed) }
      }
      if (mounted.current) {
        if (success) setMessage(action.type === 'upload' ? c.uploaded : c.removed)
        setJob(null); setProgress(null); onBusyChange(false)
      }
      controller.current = null
      lock.current = false
    }
  }

  function upload(kind: ApiFileKind, file: File) {
    if (blocked || lock.current || exam.files.some(item => item.kind === kind)) return
    void run({ type: 'upload', kind }, async () => {
      if (!basicValid(file)) throw new ApiError(400,c.invalid)
      const abort = new AbortController()
      controller.current = abort
      const header = await file.slice(0,5).text()
      if (header !== '%PDF-') throw new ApiError(400,c.signature)
      if (!mounted.current || abort.signal.aborted) throw new DOMException('Upload cancelled','AbortError')
      const pdf = file.type === 'application/pdf' ? file : new File([file],file.name,{ type:'application/pdf' })
      await adminFilesApi.upload(exam.id,kind,pdf,{
        signal:abort.signal, onProgress:p => { if (mounted.current) setProgress(p) },
      })
    })
  }

  function remove(file: ApiExamFile) {
    if (blocked || lock.current || !window.confirm(c.confirm + '\n' + file.originalName)) return
    void run({ type:'remove',kind:file.kind },async () => {
      const result = await adminFilesApi.remove(exam.id,file.id)
      if (!result.deleted) throw new Error('Delete not confirmed')
    })
  }

  async function retryRefresh() {
    if (lock.current || !allowed || disabled) return
    lock.current = true
    onBusyChange(true)
    setRefreshing(true)
    try { await refreshFiles(); if (mounted.current) { setNeedsRefresh(false); setError('') } }
    catch { if (mounted.current) { setNeedsRefresh(true); setError(c.refreshFailed) } }
    finally { lock.current = false; if (mounted.current) { setRefreshing(false); onBusyChange(false) } }
  }

  return <section aria-labelledby="pdf-files-heading" className="space-y-4 rounded-xl border bg-card p-5">
    <h2 id="pdf-files-heading" className="text-lg font-semibold">{c.title}</h2>
    <p className="text-sm text-muted-foreground">{c.replace}</p>
    {!allowed && <p className="text-sm text-muted-foreground">{c.draftOnly}</p>}
    <div className="grid gap-3 sm:grid-cols-2">
      {(['EXAM','SOLUTION'] as const).map(kind => {
        const existing = exam.files.find(file => file.kind === kind)
        return <FileSlot key={kind + ':' + (existing?.id ?? 'empty')} kind={kind} existing={existing}
          copy={c} disabled={blocked} onUpload={upload} onRemove={remove} />
      })}
    </div>
    {job && <div role="status" className="space-y-2 rounded-lg border bg-muted/30 p-4">
      <p className="flex items-center gap-2 text-sm"><LoaderCircle className="size-4 animate-spin" />
        {job.type === 'remove' ? c.removing : progress?.percent === 100 ? c.processing : c.uploading}</p>
      {job.type === 'upload' && <>
        {progress?.percent != null ? <div className="space-y-1">
          <progress max={100} value={progress.percent} className="h-2 w-full" aria-label={c.uploading} />
          <p className="text-end text-xs tabular-nums">{progress.percent}%</p>
        </div> : <progress className="h-2 w-full" aria-label={c.uploading} />}
        <Button type="button" variant="outline" size="sm" onClick={() => controller.current?.abort()}>{c.cancel}</Button>
      </>}
    </div>}
    {message && <p role="status" className="text-sm text-green-600 dark:text-green-400">{message}</p>}
    {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    <Button type="button" size="sm" variant="outline" disabled={!allowed || disabled || !!job || refreshing}
      onClick={() => void retryRefresh()}><RefreshCw />{c.refresh}</Button>
  </section>
}
