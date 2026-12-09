import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowLeft, CircleCheck, Download, FileCheck2, Flag, FlaskConical, Info, Link2, LoaderCircle, Share2, TriangleAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import Breadcrumbs from '@/components/common/Breadcrumbs'
import CatalogGate from '@/components/common/CatalogGate'
import Container from '@/components/common/Container'
import SectionHeader, { SectionLink } from '@/components/common/SectionHeader'
import { DetailSkeleton } from '@/components/common/Skeletons'
import ExamCard from '@/components/exams/ExamCard'
import PdfFileIcon from '@/components/exams/PdfFileIcon'
import PdfLoading from '@/components/exams/PdfLoading'
import { useExamActions } from '@/components/exams/exam-actions-context'
import { useCatalog } from '@/data/CatalogProvider'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useExamDownload } from '@/hooks/useExamDownload'
import { useLang, useLocalize } from '@/hooks/useLocale'
import { formatAcademicYear, formatBytes, formatDate, formatNumber } from '@/lib/format'
import { NotFoundContent } from './NotFoundPage'

const PdfViewer = lazy(() => import('@/components/exams/PdfViewer'))

export default function ExamDetailPage() {
  return (
    <CatalogGate fallback={<DetailSkeleton />}>
      <ExamDetailContent />
    </CatalogGate>
  )
}

function ExamDetailContent() {
  const { examId } = useParams()
  const { t } = useTranslation()
  const L = useLocalize()
  const lang = useLang()
  const navigate = useNavigate()
  const location = useLocation()
  const { index } = useCatalog()
  const { download, isPending } = useExamDownload()
  const { report } = useExamActions()
  const candidate = index.examById.get(examId ?? '')
  const exam = candidate?.published ? candidate : undefined
  const from = (location.state as { from?: string } | null)?.from
  useDocumentTitle(exam?.title ?? t('notFound.title'))

  useEffect(() => {
    if (!exam) return
    document.body.classList.add('has-mobile-action-bar')
    return () => document.body.classList.remove('has-mobile-action-bar')
  }, [exam])

  const subject = exam ? index.subjectById.get(exam.subjectId) : undefined
  const spec = subject ? index.specById.get(subject.specializationId) : undefined
  const uni = exam ? index.uniById.get(exam.universityId) : undefined
  if (!exam || !subject || !spec || !uni) return <NotFoundContent title={t('notFound.exam')} body={t('notFound.examBody')} />

  const field = index.fieldById.get(spec.fieldId)
  const subjectHref = `/specializations/${spec.slug}/${subject.slug}`
  const sameSubject = (index.examsBySubject.get(subject.id) ?? []).filter((e) => e.id !== exam.id).sort((a, b) => b.year - a.year)
  const sameUniversity = (index.examsBySpec.get(spec.id) ?? []).filter((e) => e.subjectId !== subject.id && e.universityId === exam.universityId)
  const related = [...sameSubject, ...sameUniversity].slice(0, 4)
  const otherSubjects = (index.subjectsBySpec.get(spec.id) ?? []).filter((s) => s.id !== subject.id)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success(t('detail.linkCopied'))
    } catch {
      toast.error(t('detail.copyFailed'), { description: window.location.href })
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: exam!.title, url: window.location.href })
      } catch {
        // The user dismissed the share sheet.
      }
    } else {
      void copyLink()
    }
  }

  const details: Array<{ label: string; value: ReactNode }> = [
    { label: t('detail.fields.subject'), value: <Link to={subjectHref} className="text-brand hover:underline">{L(subject.name)}</Link> },
    { label: t('detail.fields.specialization'), value: <Link to={`/specializations/${spec.slug}`} className="text-brand hover:underline">{L(spec.name)}</Link> },
    { label: t('detail.fields.university'), value: L(uni.name) },
    { label: t('detail.fields.year'), value: formatAcademicYear(exam.year) },
    { label: t('detail.fields.language'), value: t(`languages.${exam.language}`) },
    { label: t('detail.fields.pages'), value: exam.pages ? formatNumber(exam.pages, lang) : t('detail.unknown') },
    { label: t('detail.fields.size'), value: formatBytes(exam.fileSize, lang) },
    { label: t('detail.fields.solution'), value: exam.hasSolution ? t('common.yes') : t('common.no') },
    { label: t('detail.fields.added'), value: formatDate(exam.addedAt, lang) },
    ...(exam.downloadCount !== null ? [{ label: t('detail.fields.downloads'), value: formatNumber(exam.downloadCount, lang) }] : []),
  ]

  const pending = isPending(exam)
  const downloadLabel = exam.fileAvailable ? t('exam.downloadPdf') : t('exam.unavailable')

  return (
    <>
      <Container className="pt-6 sm:pt-8">
        <Breadcrumbs
          items={[
            { label: t('nav.home'), to: '/' },
            { label: field ? L(field.name) : t('nav.specializations'), to: '/specializations' },
            { label: L(spec.name), to: `/specializations/${spec.slug}` },
            { label: L(subject.name), to: subjectHref },
            { label: `${L(uni.shortName)} · ${formatAcademicYear(exam.year)}` },
          ]}
        />

        <div className="mt-4">
          {from ? (
            <Button variant="ghost" size="sm" className="-ms-3 text-muted-foreground" onClick={() => navigate(-1)}>
              <ArrowLeft className="rtl:rotate-180" />
              {t('detail.backToResults')}
            </Button>
          ) : (
            <Button asChild variant="ghost" size="sm" className="-ms-3 text-muted-foreground">
              <Link to={subjectHref}>
                <ArrowLeft className="rtl:rotate-180" />
                {t('detail.backToSubject', { subject: L(subject.name) })}
              </Link>
            </Button>
          )}
        </div>

        <header className="mt-3 flex items-start gap-4">
          <PdfFileIcon className="mt-1 hidden sm:flex" />
          <div className="min-w-0">
            <h1 className="text-xl font-semibold leading-snug text-balance sm:text-2xl" dir="auto" lang={exam.language}>
              {exam.title}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {L(uni.name)} · {formatAcademicYear(exam.year)}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {exam.hasSolution ? (
                <Badge variant="success">
                  <CircleCheck />
                  {t('exam.solutionAvailable')}
                </Badge>
              ) : (
                <Badge variant="muted">{t('exam.noSolution')}</Badge>
              )}
              {!exam.fileAvailable && (
                <Badge variant="warning">
                  <TriangleAlert />
                  {t('exam.fileUnavailable')}
                </Badge>
              )}
              {exam.isSample && (
                <Badge variant="brand">
                  <FlaskConical />
                  {t('detail.sampleBadge')}
                </Badge>
              )}
            </div>
          </div>
        </header>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <Suspense
              fallback={
                <div className="relative h-[70vh] min-h-[420px] rounded-xl border bg-muted/50">
                  <PdfLoading />
                </div>
              }
            >
              <PdfViewer exam={exam} className="h-[68vh] min-h-[420px] lg:h-[74vh]" />
            </Suspense>
            {exam.fileAvailable && (
              <p className="mt-3 text-sm text-muted-foreground">
                {t('detail.previewHelp')}{' '}
                <button type="button" onClick={() => void download(exam)} className="rounded-sm font-medium text-brand hover:underline">
                  {t('detail.downloadInstead')}
                </button>
              </p>
            )}
            {exam.isSample && (
              <div className="mt-5 flex gap-3 rounded-lg border border-brand/20 bg-brand-soft/50 p-4 text-sm">
                <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <p className="text-foreground/85">{t('detail.sampleNotice')}</p>
              </div>
            )}
            {exam.description && (
              <section className="mt-8" aria-labelledby="exam-description">
                <h2 id="exam-description" className="font-semibold">
                  {t('detail.description')}
                </h2>
                <p className="mt-2 whitespace-pre-line text-muted-foreground">{exam.description}</p>
              </section>
            )}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start" aria-label={t('detail.actions')}>
            <div className="space-y-2 rounded-xl border bg-card p-4">
              <Button size="lg" className="w-full" onClick={() => void download(exam)} disabled={!exam.fileAvailable || pending}>
                {pending ? <LoaderCircle className="animate-spin" /> : <Download />}
                {downloadLabel}
              </Button>
              {exam.hasSolution ? (
                <Button size="lg" variant="outline" className="w-full" onClick={() => void download(exam, 'solution')} disabled={isPending(exam, 'solution')}>
                  {isPending(exam, 'solution') ? <LoaderCircle className="animate-spin" /> : <FileCheck2 />}
                  {t('exam.downloadSolution')}
                </Button>
              ) : (
                <p className="rounded-md bg-muted/70 px-3 py-2.5 text-center text-sm text-muted-foreground">{t('detail.noSolutionYet')}</p>
              )}
              <div className="grid grid-cols-3 gap-1 pt-2">
                {[
                  { icon: Link2, label: t('detail.copyLink'), onClick: () => void copyLink() },
                  { icon: Share2, label: t('detail.share'), onClick: () => void share() },
                  { icon: Flag, label: t('detail.report'), onClick: () => report(exam) },
                ].map((action) => (
                  <Button key={action.label} variant="ghost" className="h-auto flex-col gap-1.5 px-1 py-2.5 text-xs font-medium text-muted-foreground hover:text-foreground" onClick={action.onClick}>
                    <action.icon className="size-4" />
                    <span className="whitespace-normal leading-tight">{action.label}</span>
                  </Button>
                ))}
              </div>
            </div>

            <section className="rounded-xl border bg-card" aria-labelledby="exam-details">
              <h2 id="exam-details" className="border-b px-4 py-3 text-sm font-semibold">
                {t('detail.details')}
              </h2>
              <dl className="divide-y text-sm">
                {details.map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-4 px-4 py-2.5">
                    <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
                    <dd className="min-w-0 text-end font-medium">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </aside>
        </div>

        {related.length > 0 && (
          <section aria-labelledby="related-heading" className="mt-16">
            <SectionHeader id="related-heading" title={t('detail.relatedTitle')} description={t('detail.relatedDescription')} action={<SectionLink to={subjectHref} label={t('detail.allForSubject')} />} />
            <ul className="mt-5 grid gap-3">
              {related.map((e) => (
                <li key={e.id}>
                  <ExamCard exam={e} dense />
                </li>
              ))}
            </ul>
          </section>
        )}

        {otherSubjects.length > 0 && (
          <section aria-labelledby="continue-heading" className="mt-14">
            <h2 id="continue-heading" className="text-base font-semibold">
              {t('detail.continueTitle', { spec: L(spec.name) })}
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {otherSubjects.map((s) => (
                <li key={s.id}>
                  <Link to={`/specializations/${spec.slug}/${s.slug}`} className="inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-3 text-sm font-medium transition-colors hover:border-foreground/20 hover:bg-accent/60">
                    {L(s.name)}
                    <span className="text-xs font-normal text-muted-foreground tabular">{index.examsBySubject.get(s.id)?.length ?? 0}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Container>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 pt-3 pb-safe backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg gap-2">
          {exam.hasSolution && (
            <Button variant="outline" className="h-12 flex-1" onClick={() => void download(exam, 'solution')} disabled={isPending(exam, 'solution')}>
              <FileCheck2 />
              {t('exam.solution')}
            </Button>
          )}
          <Button className="h-12 flex-[2]" onClick={() => void download(exam)} disabled={!exam.fileAvailable || pending}>
            {pending ? <LoaderCircle className="animate-spin" /> : <Download />}
            {downloadLabel}
          </Button>
        </div>
      </div>
    </>
  )
}
