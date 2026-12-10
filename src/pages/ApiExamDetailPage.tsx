import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { FileText } from 'lucide-react'
import { useExam } from '@/hooks/queries/useExams'
import { useLang } from '@/hooks/useLocale'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { getLocalizedName } from '@/lib/localization'
import { subjectPath } from '@/lib/catalog-routes'
import Container from '@/components/common/Container'
import PageHeader from '@/components/common/PageHeader'
import ApiQueryGate from '@/components/common/ApiQueryGate'
import { ExplorerSkeleton } from '@/components/common/Skeletons'
import { NotFoundContent } from './NotFoundPage'

export default function ApiExamDetailPage() {
  const { examId = '' } = useParams()
  const { t } = useTranslation()
  const lang = useLang()
  const valid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(examId)
  const query = useExam(valid ? examId : '')
  const exam = query.data
  useDocumentTitle(exam?.title ?? t('exam.details'))
  const error = query.error as { status?: number; statusCode?: number } | null
  if (!valid || error?.status === 404 || error?.statusCode === 404) return <NotFoundContent title={t('notFound.exam')} />
  return <ApiQueryGate queries={[query]} fallback={<ExplorerSkeleton />}>
    {!exam ? <NotFoundContent title={t('notFound.exam')} /> : <>
      <PageHeader breadcrumbs={[{ label: t('nav.home'), to: '/' }, { label: t('nav.browse'), to: '/exams' }, { label: exam.title }]} title={exam.title} description={exam.description ?? ''} />
      <Container className="space-y-8 py-8">
        <dl className="grid gap-4 rounded-xl border bg-card p-5 sm:grid-cols-2">
          <div><dt className="text-sm text-muted-foreground">{t('detail.fields.subject')}</dt><dd>{getLocalizedName(exam.subject,lang)}</dd></div>
          <div><dt className="text-sm text-muted-foreground">{t('detail.fields.university')}</dt><dd>{getLocalizedName(exam.university,lang)}</dd></div>
          <div><dt className="text-sm text-muted-foreground">{t('apiPages.year')}</dt><dd>{exam.academicYear}</dd></div>
          <div><dt className="text-sm text-muted-foreground">{t('exam.solutionAvailable')}</dt><dd>{t(exam.hasSolution ? 'common.yes' : 'common.no')}</dd></div>
        </dl>
        <section>
          <h2 className="font-semibold">{t('exam.details')}</h2>
          <ul className="mt-4 grid gap-3">{exam.files.map(file => <li key={file.id} className="flex items-center gap-3 rounded-xl border bg-card p-4"><FileText className="size-5 shrink-0" /><div className="min-w-0"><p className="break-all font-medium">{file.originalName}</p><p className="text-sm text-muted-foreground">{t(file.kind === 'EXAM' ? 'viewer.paper' : 'exam.solution')} · {Math.ceil(file.sizeBytes / 1024)} KB</p></div></li>)}</ul>
          <p className="mt-3 text-sm text-muted-foreground">{t('apiPages.fileActionsPending')}</p>
        </section>
        <nav className="flex flex-wrap gap-3">{exam.specializations.map(spec => <Link key={spec.id} to={subjectPath(spec.field.slug,spec.slug,exam.subject.slug)} className="rounded-md border px-3 py-2 text-sm hover:bg-accent">{getLocalizedName(spec,lang)}</Link>)}</nav>
      </Container>
    </>}
  </ApiQueryGate>
}
