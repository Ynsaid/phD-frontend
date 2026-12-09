import { lazy, Suspense } from 'react'
import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Download, FileCheck2, LoaderCircle, PanelsTopLeft, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useCatalog } from '@/data/CatalogProvider'
import type { ExamPaper } from '@/data/types'
import { useExamDownload } from '@/hooks/useExamDownload'
import { useLocalize } from '@/hooks/useLocale'
import { formatAcademicYear } from '@/lib/format'
import PdfFileIcon from './PdfFileIcon'
import PdfLoading from './PdfLoading'

const PdfViewer = lazy(() => import('./PdfViewer'))

interface Props {
  exam: ExamPaper
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function PreviewDialog({ exam, open, onOpenChange }: Props) {
  const { t } = useTranslation()
  const L = useLocalize()
  const location = useLocation()
  const { index } = useCatalog()
  const { download, isPending } = useExamDownload()
  const subject = index.subjectById.get(exam.subjectId)
  const uni = index.uniById.get(exam.universityId)
  const detailsLink = (
    <Link to={`/exams/${exam.id}`} state={{ from: location.pathname + location.search }} onClick={() => onOpenChange(false)}>
      <PanelsTopLeft className="sm:hidden" />
      <span className="hidden sm:inline">{t('preview.openDetails')}</span>
      <ArrowRight className="hidden sm:block rtl:rotate-180" />
    </Link>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className="flex h-dvh max-h-dvh w-full max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:h-[min(92dvh,980px)] sm:w-[calc(100%-3rem)] sm:max-w-5xl sm:rounded-xl sm:border"
      >
        <div className="flex items-start gap-3 border-b px-4 py-3 sm:px-5 sm:py-4">
          <PdfFileIcon className="hidden sm:flex" />
          <div className="min-w-0 flex-1">
            <DialogTitle className="line-clamp-2 text-base leading-snug sm:text-lg" dir="auto" lang={exam.language}>
              {exam.title}
            </DialogTitle>
            <DialogDescription className="mt-1 truncate">
              {[L(uni?.shortName), formatAcademicYear(exam.year), L(subject?.name)].filter(Boolean).join(' · ')}
            </DialogDescription>
          </div>
          <DialogClose asChild>
            <Button variant="ghost" size="icon-sm" aria-label={t('common.close')} className="-me-1.5 shrink-0">
              <X className="size-5" />
            </Button>
          </DialogClose>
        </div>

        <div className="relative min-h-0 flex-1">
          {open && (
            <Suspense fallback={<PdfLoading />}>
              <PdfViewer exam={exam} bare className="absolute inset-0" />
            </Suspense>
          )}
        </div>

        <div className="flex items-center gap-2 border-t px-4 py-3 pb-safe sm:px-5">
          <Button asChild variant="ghost" className="shrink-0 px-3" aria-label={t('preview.openDetails')}>
            {detailsLink}
          </Button>
          <div className="flex flex-1 justify-end gap-2">
            {exam.hasSolution && (
              <Button variant="outline" className="flex-1 sm:flex-none" onClick={() => void download(exam, 'solution')} disabled={isPending(exam, 'solution')}>
                {isPending(exam, 'solution') ? <LoaderCircle className="animate-spin" /> : <FileCheck2 />}
                {t('exam.solution')}
              </Button>
            )}
            <Button className="flex-1 sm:flex-none" onClick={() => void download(exam)} disabled={!exam.fileAvailable || isPending(exam)}>
              {isPending(exam) ? <LoaderCircle className="animate-spin" /> : <Download />}
              {exam.fileAvailable ? t('exam.downloadPdf') : t('exam.unavailable')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
