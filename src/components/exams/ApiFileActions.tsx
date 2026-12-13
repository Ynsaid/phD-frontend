import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/TextLayer.css'

import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  LoaderCircle,
  Minus,
  Plus,
  RefreshCw,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { storageApi } from '@/api/storage.api'

import type { ApiExamFile, ApiFileAccessLink } from '@/api/types'

// Vite builds the PDF.js worker locally, without a CDN.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

const PDF_MIME_TYPE = 'application/pdf'
const PDF_OPTIONS = {
  isEvalSupported: false,
  enableXfa: false,
  cMapUrl: import.meta.env.BASE_URL + 'pdfjs/cmaps/',
  cMapPacked: true,
  standardFontDataUrl: import.meta.env.BASE_URL + 'pdfjs/standard_fonts/',
  wasmUrl: import.meta.env.BASE_URL + 'pdfjs/wasm/',
}

interface ApiFileActionsProps {
  file: ApiExamFile
}

interface PreviewState {
  blob: Blob
  expiresAt: number
}

function validateFileLink(response: ApiFileAccessLink): string {
  const url = new URL(response.url)

  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('Invalid file URL')
  }

  return url.href
}

function PreviewLoading() {
  const { t } = useTranslation()

  return (
    <div
      role="status"
      className="flex min-h-32 flex-1 items-center justify-center gap-3 p-4 text-muted-foreground"
    >
      <LoaderCircle className="size-6 animate-spin" aria-hidden="true" />
      <span>{t('common.loading', { defaultValue: 'Loading…' })}</span>
    </div>
  )
}

function PdfPreview({
  blob,
  onRetry,
}: {
  blob: Blob
  onRetry: () => void
}) {
  const { t } = useTranslation()
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    const updateWidth = () => {
      setWidth(Math.max(0, Math.min(900, viewport.clientWidth - 24)))
    }

    updateWidth()
    const observer = new ResizeObserver(updateWidth)
    observer.observe(viewport)

    return () => observer.disconnect()
  }, [])

  const errorContent = (
    <div role="alert" className="grid justify-items-center gap-3 p-6 text-center">
      <p className="text-sm text-destructive">
        {t('viewer.error.failed.title')}
      </p>
      <Button type="button" variant="outline" onClick={onRetry}>
        <RefreshCw className="size-4" />
        {t('common.retry')}
      </Button>
    </div>
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border">
      <div
        dir="ltr"
        className="flex shrink-0 flex-wrap items-center justify-center gap-2 border-b bg-muted/50 p-2"
      >
        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={page <= 1 || pageCount === 0}
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          aria-label={t('viewer.previousPage', { defaultValue: 'Previous page' })}
        >
          <ChevronLeft className="size-4" />
        </Button>

        <span className="min-w-16 text-center text-sm tabular-nums" aria-live="polite">
          {pageCount > 0 ? `${page} / ${pageCount}` : '—'}
        </span>

        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={pageCount === 0 || page >= pageCount}
          onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
          aria-label={t('viewer.nextPage', { defaultValue: 'Next page' })}
        >
          <ChevronRight className="size-4" />
        </Button>

        <div aria-hidden="true" className="mx-1 h-6 w-px bg-border" />

        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={pageCount === 0 || zoom <= 0.5}
          onClick={() => setZoom((current) => Math.max(0.5, current - 0.25))}
          aria-label={t('viewer.zoomOut', { defaultValue: 'Zoom out' })}
        >
          <Minus className="size-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pageCount === 0}
          onClick={() => setZoom(1)}
          aria-label={t('viewer.resetZoom', { defaultValue: 'Reset zoom' })}
          className="min-w-14 tabular-nums"
        >
          {Math.round(zoom * 100)}%
        </Button>

        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={pageCount === 0 || zoom >= 2}
          onClick={() => setZoom((current) => Math.min(2, current + 0.25))}
          aria-label={t('viewer.zoomIn', { defaultValue: 'Zoom in' })}
        >
          <Plus className="size-4" />
        </Button>
      </div>

      <div
        ref={viewportRef}
        className="min-h-0 flex-1 overflow-auto bg-muted/60 p-3"
        dir="ltr"
      >
        <Document
          file={blob}
          options={PDF_OPTIONS}
          loading={<PreviewLoading />}
          error={errorContent}
          onLoadSuccess={({ numPages }) => {
            setPageCount(numPages)
            setPage(1)
          }}
          onLoadError={() => setPageCount(0)}
        >
          {pageCount > 0 && width > 0 && (
            <Page
              pageNumber={page}
              width={width}
              scale={zoom}
              devicePixelRatio={Math.min(window.devicePixelRatio || 1, 2)}
              renderAnnotationLayer={false}
              renderTextLayer
              loading={<PreviewLoading />}
              error={errorContent}
              className="mx-auto w-fit shadow-sm"
            />
          )}
        </Document>
      </div>
    </div>
  )
}

export default function ApiFileActions({ file }: ApiFileActionsProps) {
  const { t } = useTranslation()

  const [previewOpen, setPreviewOpen] = useState(false)
  const [preview, setPreview] = useState<PreviewState | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [downloadLoading, setDownloadLoading] = useState(false)
  const [previewError, setPreviewError] = useState(false)
  const [downloadError, setDownloadError] = useState(false)
  const [expired, setExpired] = useState(false)

  const previewController = useRef<AbortController | null>(null)
  const downloadController = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => {
      previewController.current?.abort()
      downloadController.current?.abort()
      previewController.current = null
      downloadController.current = null
    }
  }, [])

  useEffect(() => {
    if (!preview) return

    const remaining = Math.max(0, preview.expiresAt - Date.now())

    const timer = window.setTimeout(() => {
      setPreview(null)
      setExpired(true)
    }, remaining)

    return () => window.clearTimeout(timer)
  }, [preview])

  const handlePreview = async () => {
    if (previewController.current) return

    const controller = new AbortController()
    previewController.current = controller

    setPreviewOpen(true)
    setPreviewLoading(true)
    setPreviewError(false)
    setExpired(false)
    setPreview(null)

    const requestedAt = Date.now()

    try {
      const response = await storageApi.getPreviewUrl(file.id, controller.signal)

      if (
        controller.signal.aborted ||
        previewController.current !== controller
      ) return

      const url = validateFileLink(response)

      if (!Number.isFinite(response.expiresIn) || response.expiresIn <= 0) {
        throw new Error('Invalid expiration')
      }

      const expiresAt = requestedAt + response.expiresIn * 1000

      if (expiresAt <= Date.now()) {
        setExpired(true)
        return
      }

      // Fetch reads the PDF into memory, so attachment does not
      // trigger the browser's file-download UI.
      const pdfResponse = await fetch(url, {
        method: 'GET',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        redirect: 'error',
        signal: controller.signal,
      })

      if (!pdfResponse.ok) {
        throw new Error('Unable to fetch PDF')
      }

      const mimeType = pdfResponse.headers.get('Content-Type')
        ?.split(';')[0].trim().toLowerCase()

      if (mimeType !== PDF_MIME_TYPE) {
        throw new Error('Invalid PDF content type')
      }

      const blob = await pdfResponse.blob()

      if (
        controller.signal.aborted ||
        previewController.current !== controller
      ) return

      if (blob.size === 0 || blob.size !== file.sizeBytes) {
        throw new Error('PDF size does not match')
      }

      if (expiresAt <= Date.now()) {
        setExpired(true)
        return
      }

      setPreview({ blob, expiresAt })
    } catch {
      if (
        !controller.signal.aborted &&
        previewController.current === controller
      ) {
        setPreviewError(true)
      }
    } finally {
      if (previewController.current === controller) {
        previewController.current = null
        setPreviewLoading(false)
      }
    }
  }

  const handleClosePreview = () => {
    previewController.current?.abort()
    previewController.current = null

    setPreviewOpen(false)
    setPreview(null)
    setExpired(false)
    setPreviewError(false)
    setPreviewLoading(false)
  }

  const handleDownload = async () => {
    if (downloadController.current) return

    const controller = new AbortController()
    downloadController.current = controller

    setDownloadLoading(true)
    setDownloadError(false)

    try {
      const response = await storageApi.getDownloadUrl(file.id, controller.signal)

      if (
        controller.signal.aborted ||
        downloadController.current !== controller
      ) return

      const url = validateFileLink(response)
      const link = document.createElement('a')

      link.href = url
      link.rel = 'noopener noreferrer'
      link.referrerPolicy = 'no-referrer'

      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch {
      if (
        !controller.signal.aborted &&
        downloadController.current === controller
      ) {
        setDownloadError(true)
      }
    } finally {
      if (downloadController.current === controller) {
        downloadController.current = null
        setDownloadLoading(false)
      }
    }
  }

  const sizeMB = (file.sizeBytes / (1024 * 1024)).toFixed(2)
  const fileLabel =
    file.kind === 'SOLUTION' ? t('exam.solution') : t('viewer.paper')

  const downloadLabel =
    file.kind === 'SOLUTION'
      ? t('exam.downloadSolution')
      : t('exam.downloadPdf')

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border bg-red-500/10 text-red-600 dark:text-red-400">
            <FileText className="size-6" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="font-semibold">{fileLabel}</p>

            <p className="mt-1 break-all text-sm text-muted-foreground">
              {file.originalName}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>PDF</span>
              <span aria-hidden="true">·</span>
              <span>{sizeMB} MB</span>

              {file.pageCount !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{t('exam.pages', { count: file.pageCount })}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={handlePreview}
            disabled={previewLoading}
          >
            <Eye className="size-4" />
            {t('exam.preview')}
          </Button>

          <Button
            type="button"
            onClick={handleDownload}
            disabled={downloadLoading}
          >
            {downloadLoading ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            {downloadLabel}
          </Button>
        </div>

        {downloadError && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {t('download.failed.title')}
          </p>
        )}
      </div>

      <Dialog
        open={previewOpen}
        onOpenChange={(open) => {
          if (!open) handleClosePreview()
        }}
      >
        <DialogContent className="flex h-[90dvh] w-[95vw] max-w-6xl flex-col gap-3 overflow-hidden p-4 sm:max-w-6xl sm:p-6">
          <DialogHeader className="shrink-0 pe-8">
            <DialogTitle className="flex items-center gap-2">
              <FileText className="size-5 shrink-0 text-red-500" />
              {fileLabel}
            </DialogTitle>

            <DialogDescription className="break-all">
              {file.originalName} · {sizeMB} MB
            </DialogDescription>
          </DialogHeader>

          {previewLoading && <PreviewLoading />}

          {(previewError || expired) && !previewLoading && (
            <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm text-muted-foreground">
                {expired
                  ? t('viewer.expired', { defaultValue: 'Preview link expired' })
                  : t('viewer.error.failed.title')}
              </p>
              <Button type="button" variant="outline" onClick={handlePreview}>
                <RefreshCw className="size-4" />
                {t('common.retry')}
              </Button>
            </div>
          )}

          {preview && !previewLoading && (
            <PdfPreview blob={preview.blob} onRetry={handlePreview} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
