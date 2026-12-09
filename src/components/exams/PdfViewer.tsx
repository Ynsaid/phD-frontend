import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, ExternalLink, FileText, FileX, Flag, Maximize2, Minimize2, MonitorSmartphone, RefreshCw, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCatalog } from '@/data/CatalogProvider'
import { FileAccessError, type FileErrorReason } from '@/data/repository'
import type { ExamPaper, FileKind } from '@/data/types'
import { useExamDownload } from '@/hooks/useExamDownload'
import { cn } from '@/lib/utils'
import { useExamActions } from './exam-actions-context'
import PdfLoading from './PdfLoading'

type ViewerState =
  | { status: 'loading' }
  | { status: 'ready'; url: string }
  | { status: 'unsupported'; url: string }
  | { status: 'error'; reason: FileErrorReason }

function canPreviewInline(): boolean {
  if (typeof navigator.pdfViewerEnabled === 'boolean') return navigator.pdfViewerEnabled
  return !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
}

interface Props {
  exam: ExamPaper
  kind?: FileKind
  className?: string
  /** Drop the outer border when embedded in a dialog. */
  bare?: boolean
}

export default function PdfViewer({ exam, kind = 'paper', className, bare = false }: Props) {
  const { repository } = useCatalog()
  const { t } = useTranslation()
  const { download, isPending } = useExamDownload()
  const { report } = useExamActions()
  const [state, setState] = useState<ViewerState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    repository
      .getFileUrl(exam, kind)
      .then((url) => !cancelled && setState({ status: canPreviewInline() ? 'ready' : 'unsupported', url }))
      .catch((error) => !cancelled && setState({ status: 'error', reason: error instanceof FileAccessError ? error.reason : 'failed' }))
    return () => {
      cancelled = true
    }
  }, [repository, exam, kind, attempt])

  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === containerRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const url = state.status === 'ready' || state.status === 'unsupported' ? state.url : null
  const openInNewTab = () => url && window.open(url, '_blank', 'noopener')

  async function toggleFullscreen() {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
      return
    }
    try {
      if (!containerRef.current?.requestFullscreen) throw new Error('unsupported')
      await containerRef.current.requestFullscreen()
    } catch {
      // Fullscreen can be blocked (iOS, embedded frames): the browser's own viewer is the next best thing.
      openInNewTab()
    }
  }

  const downloadButton = (variant: 'default' | 'outline' = 'default') => (
    <Button variant={variant} onClick={() => void download(exam, kind)} disabled={isPending(exam, kind)}>
      <Download />
      {kind === 'solution' ? t('exam.downloadSolution') : t('exam.downloadPdf')}
    </Button>
  )

  return (
    <div ref={containerRef} className={cn('flex flex-col overflow-hidden bg-muted/50', !bare && 'rounded-xl border', isFullscreen && 'rounded-none border-0 bg-background', className)}>
      <div className="flex h-11 shrink-0 items-center gap-1 border-b bg-background/90 ps-3.5 pe-1.5 text-sm">
        <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="ms-1.5 min-w-0 flex-1 truncate text-muted-foreground">
          {kind === 'solution' ? t('viewer.solution') : t('viewer.paper')}
          {exam.pages && kind === 'paper' ? ` · ${t('exam.pages', { count: exam.pages })}` : ''}
        </span>
        {url && (
          <Button variant="ghost" size="xs" onClick={openInNewTab} aria-label={t('viewer.newTab')}>
            <ExternalLink />
            <span className="hidden sm:inline">{t('viewer.newTab')}</span>
          </Button>
        )}
        <Button variant="ghost" size="xs" onClick={() => void toggleFullscreen()} disabled={state.status !== 'ready'} aria-pressed={isFullscreen} aria-label={isFullscreen ? t('viewer.exitFullscreen') : t('viewer.fullscreen')}>
          {isFullscreen ? <Minimize2 /> : <Maximize2 />}
          <span className="hidden sm:inline">{isFullscreen ? t('viewer.exitFullscreen') : t('viewer.fullscreen')}</span>
        </Button>
      </div>

      <div className="relative min-h-0 flex-1">
        {state.status === 'loading' && <PdfLoading />}
        {state.status === 'ready' && (
          <iframe key={state.url} src={`${state.url}#view=FitH`} title={t('viewer.iframeTitle', { title: exam.title })} className="absolute inset-0 size-full bg-white" />
        )}
        {state.status === 'unsupported' && (
          <ViewerMessage icon={MonitorSmartphone} title={t('viewer.unsupported.title')} body={t('viewer.unsupported.body')}>
            {downloadButton()}
            <Button variant="outline" onClick={openInNewTab}>
              <ExternalLink />
              {t('viewer.newTab')}
            </Button>
          </ViewerMessage>
        )}
        {state.status === 'error' && (
          <ViewerMessage
            icon={state.reason === 'offline' ? WifiOff : FileX}
            title={t(`viewer.error.${state.reason}.title`)}
            body={t(`viewer.error.${state.reason}.body`)}
          >
            {state.reason !== 'unavailable' && (
              <Button onClick={() => setAttempt((a) => a + 1)}>
                <RefreshCw />
                {t('common.retry')}
              </Button>
            )}
            {state.reason === 'failed' && downloadButton('outline')}
            <Button variant="outline" onClick={() => report(exam)}>
              <Flag />
              {t('report.action')}
            </Button>
          </ViewerMessage>
        )}
      </div>
    </div>
  )
}

function ViewerMessage({ icon: Icon, title, body, children }: { icon: typeof FileX; title: string; body: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-y-auto p-6">
      <div className="max-w-sm text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-background text-muted-foreground shadow-xs ring-1 ring-border">
          <Icon className="size-6" aria-hidden />
        </span>
        <h3 className="mt-4 font-semibold">{title}</h3>
        <p className="mt-1.5 text-sm text-muted-foreground text-pretty">{body}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>
      </div>
    </div>
  )
}
