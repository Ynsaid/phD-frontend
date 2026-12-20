import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/TextLayer.css'

import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RefreshCw,
} from 'lucide-react'

import { Button } from '@/components/ui/button'

// Vite builds the PDF.js worker locally, without a CDN.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

const PDF_OPTIONS = {
  isEvalSupported: false,
  enableXfa: false,
  cMapUrl: import.meta.env.BASE_URL + 'pdfjs/cmaps/',
  cMapPacked: true,
  standardFontDataUrl: import.meta.env.BASE_URL + 'pdfjs/standard_fonts/',
  wasmUrl: import.meta.env.BASE_URL + 'pdfjs/wasm/',
}

export default function ApiPdfPreview({
  blob,
  onRetry,
  loading,
}: {
  blob: Blob
  onRetry: () => void
  loading: ReactNode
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
          loading={loading}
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
              loading={loading}
              error={errorContent}
              className="mx-auto w-fit shadow-sm"
            />
          )}
        </Document>
      </div>
    </div>
  )
}
