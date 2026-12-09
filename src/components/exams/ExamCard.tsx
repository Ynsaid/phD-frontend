import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Building2, CalendarDays, CircleCheck, CircleMinus, Download, Eye, FileText, LoaderCircle, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Highlight from '@/components/common/Highlight'
import { useCatalog } from '@/data/CatalogProvider'
import type { ExamPaper } from '@/data/types'
import { useExamDownload } from '@/hooks/useExamDownload'
import { useLang, useLocalize } from '@/hooks/useLocale'
import { formatAcademicYear, formatBytes, formatCompact } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useExamActions } from './exam-actions-context'
import PdfFileIcon from './PdfFileIcon'

interface Props {
  exam: ExamPaper
  layout?: 'list' | 'grid'
  tokens?: string[]
  dense?: boolean
  showSubject?: boolean
}

const chip = 'inline-flex items-center gap-1 whitespace-nowrap rounded-md border bg-background px-1.5 py-0.5 text-xs text-muted-foreground [&_svg]:size-3.5 [&_svg]:shrink-0'
const NO_TOKENS: string[] = []

export default function ExamCard({ exam, layout = 'list', tokens = NO_TOKENS, dense = false, showSubject = true }: Props) {
  const { t } = useTranslation()
  const L = useLocalize()
  const lang = useLang()
  const location = useLocation()
  const { index } = useCatalog()
  const { preview } = useExamActions()
  const { download, isPending } = useExamDownload()
  const subject = index.subjectById.get(exam.subjectId)
  const spec = subject ? index.specById.get(subject.specializationId) : undefined
  const uni = index.uniById.get(exam.universityId)
  const pending = isPending(exam)

  const title = (
    <Link
      to={`/exams/${exam.id}`}
      state={{ from: location.pathname + location.search }}
      className="rounded-sm text-foreground after:absolute after:inset-0 after:rounded-xl after:content-[''] hover:text-brand"
      dir="auto"
      lang={exam.language}
    >
      <Highlight text={exam.title} tokens={tokens} />
    </Link>
  )

  const context = showSubject && subject && (
    <p className="mt-1 truncate text-sm text-muted-foreground">
      {L(subject.name)}
      {spec && <span className="text-muted-foreground/70"> · {L(spec.name)}</span>}
    </p>
  )

  const chips = (
    <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label={t('exam.details')}>
      <li className={chip} title={L(uni?.name)}>
        <Building2 aria-hidden />
        {L(uni?.shortName)}
      </li>
      <li className={chip}>
        <CalendarDays aria-hidden />
        {formatAcademicYear(exam.year)}
      </li>
      {exam.hasSolution ? (
        <li className={cn(chip, 'border-success/20 bg-success-soft text-success')}>
          <CircleCheck aria-hidden />
          {t('exam.solutionAvailable')}
        </li>
      ) : (
        !dense && (
          <li className={chip}>
            <CircleMinus aria-hidden />
            {t('exam.noSolution')}
          </li>
        )
      )}
      {!dense && exam.pages && (
        <li className={chip}>
          <FileText aria-hidden />
          {t('exam.pages', { count: exam.pages })}
        </li>
      )}
      {!dense && <li className={chip}>{formatBytes(exam.fileSize, lang)}</li>}
      <li className={cn(chip, 'font-medium uppercase')} title={t(`languages.${exam.language}`)}>
        <span className="sr-only">{t('exam.documentLanguage')}: </span>
        {exam.language}
      </li>
      {exam.downloadCount !== null && (
        <li className={chip}>
          <Download aria-hidden />
          {formatCompact(exam.downloadCount, lang)}
        </li>
      )}
      {!exam.fileAvailable && (
        <li className={cn(chip, 'border-warning/25 bg-warning-soft text-warning')}>
          <TriangleAlert aria-hidden />
          {t('exam.fileUnavailable')}
        </li>
      )}
    </ul>
  )

  const actions = (
    <>
      <Button variant="outline" onClick={() => preview(exam)} className="relative z-10 h-11 flex-1 sm:h-10 sm:flex-none" aria-label={t('exam.previewLabel', { title: exam.title })}>
        <Eye />
        {t('exam.preview')}
      </Button>
      <Button
        onClick={() => void download(exam)}
        disabled={!exam.fileAvailable || pending}
        className="relative z-10 h-11 flex-1 sm:h-10 sm:flex-none"
        aria-label={t('exam.downloadLabel', { title: exam.title })}
      >
        {pending ? <LoaderCircle className="animate-spin" /> : <Download />}
        {exam.fileAvailable ? t('exam.downloadPdf') : t('exam.unavailable')}
      </Button>
    </>
  )

  if (layout === 'grid') {
    return (
      <article className="group relative flex h-full flex-col rounded-xl border bg-card p-5 transition-[border-color,box-shadow] duration-150 hover:border-foreground/15 hover:shadow-sm">
        <PdfFileIcon />
        <h3 className="mt-4 line-clamp-3 text-[15px] font-semibold leading-snug">{title}</h3>
        {context}
        {chips}
        <div className="mt-auto flex gap-2 pt-5 [&>button]:flex-1">{actions}</div>
      </article>
    )
  }

  return (
    <article
      className={cn(
        'group relative flex flex-col gap-4 rounded-xl border bg-card transition-[border-color,box-shadow] duration-150 hover:border-foreground/15 hover:shadow-sm sm:flex-row sm:items-center sm:gap-5',
        dense ? 'p-4' : 'p-4 sm:p-5',
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <PdfFileIcon className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold leading-snug">{title}</h3>
          {context}
          {chips}
        </div>
      </div>
      <div className="flex gap-2 sm:shrink-0">{actions}</div>
    </article>
  )
}
