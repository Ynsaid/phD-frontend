import { useEffect, useRef, useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { CircleCheck, CloudUpload, RefreshCw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import PdfFileIcon from '@/components/exams/PdfFileIcon'
import { useLang } from '@/hooks/useLocale'
import { formatBytes } from '@/lib/format'
import { cn } from '@/lib/utils'

export const MAX_PDF_BYTES = 25 * 1024 * 1024

export interface UploadState {
  file: File
  progress: number
  status: 'uploading' | 'done'
}

/**
 * Simulated upload progress for the prototype. In production the file is PUT directly to
 * Cloudflare R2 using a short-lived signed URL issued by a server function, and progress comes from XHR events.
 */
export function useSimulatedUpload() {
  const [state, setState] = useState<UploadState | null>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearInterval(timer.current), [])

  const start = (file: File) => {
    window.clearInterval(timer.current)
    setState({ file, progress: 0, status: 'uploading' })
    timer.current = window.setInterval(() => {
      setState((s) => {
        if (!s) return s
        const progress = Math.min(100, s.progress + 7 + Math.random() * 15)
        if (progress >= 100) {
          window.clearInterval(timer.current)
          return { ...s, progress: 100, status: 'done' }
        }
        return { ...s, progress }
      })
    }, 150)
  }
  const clear = () => {
    window.clearInterval(timer.current)
    setState(null)
  }
  return { state, start, clear }
}

interface Props {
  id: string
  value: UploadState | null
  existingLabel?: string | null
  error?: string
  onFile: (file: File) => void
  onRemove: () => void
}

export default function FileDropzone({ id, value, existingLabel, error, onFile, onRemove }: Props) {
  const { t } = useTranslation()
  const lang = useLang()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const shownError = localError ?? error
  const errorId = `${id}-error`

  function accept(file: File | undefined) {
    if (!file) return
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    if (!isPdf) return setLocalError(t('admin.upload.errors.type'))
    if (file.size > MAX_PDF_BYTES) return setLocalError(t('admin.upload.errors.size', { size: formatBytes(MAX_PDF_BYTES, lang) }))
    if (file.size === 0) return setLocalError(t('admin.upload.errors.empty'))
    setLocalError(null)
    onFile(file)
  }

  function onDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    accept(event.dataTransfer.files?.[0])
  }

  const input = (
    <input
      ref={inputRef}
      id={id}
      type="file"
      accept="application/pdf,.pdf"
      className="sr-only"
      aria-invalid={!!shownError}
      aria-describedby={shownError ? errorId : undefined}
      onChange={(e) => {
        accept(e.target.files?.[0])
        e.target.value = ''
      }}
    />
  )

  return (
    <div>
      {value ? (
        <div className="flex items-center gap-3 rounded-xl border bg-card p-3.5">
          <PdfFileIcon size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" dir="auto">
              {value.file.name}
            </p>
            {value.status === 'uploading' ? (
              <div className="mt-2 flex items-center gap-3">
                <Progress value={value.progress} aria-label={t('admin.upload.progress')} className="flex-1" />
                <span className="w-10 text-end text-xs text-muted-foreground tabular">{Math.round(value.progress)}%</span>
              </div>
            ) : (
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-success">
                <CircleCheck className="size-3.5" aria-hidden />
                {t('admin.upload.ready', { size: formatBytes(value.file.size, lang) })}
              </p>
            )}
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onRemove} aria-label={t('admin.upload.remove', { name: value.file.name })}>
            <X />
          </Button>
        </div>
      ) : existingLabel ? (
        <div className="flex items-center gap-3 rounded-xl border bg-card p-3.5">
          <PdfFileIcon size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{existingLabel}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{t('admin.upload.current')}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
            <RefreshCw />
            {t('admin.upload.replace')}
          </Button>
          {input}
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors',
            dragging ? 'border-primary bg-brand-soft/50' : 'border-input hover:border-foreground/25 hover:bg-muted/40',
            shownError && !dragging && 'border-destructive/60',
          )}
        >
          <CloudUpload className="size-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-sm font-medium">{t('admin.upload.drop')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('admin.upload.hint', { size: formatBytes(MAX_PDF_BYTES, lang) })}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => inputRef.current?.click()}>
            {t('admin.upload.choose')}
          </Button>
          {input}
        </div>
      )}
      {shownError && (
        <p id={errorId} className="mt-2 text-sm text-danger">
          {shownError}
        </p>
      )}
    </div>
  )
}
