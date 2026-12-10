import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { FileText, FileQuestion } from 'lucide-react'
import type { ApiField, ApiSpecialization, ApiSubject } from '@/api/types'
import { useFields, useSpecializations, useSubjects } from '@/hooks/queries/useCatalog'
import { useExams } from '@/hooks/queries/useExams'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang } from '@/hooks/useLocale'
import { getLocalizedName } from '@/lib/localization'
import { fieldPath, specializationPath } from '@/lib/catalog-routes'
import Container from '@/components/common/Container'
import PageHeader, { MetaItem } from '@/components/common/PageHeader'
import ApiQueryGate from '@/components/common/ApiQueryGate'
import EmptyState from '@/components/common/EmptyState'
import { ExplorerSkeleton } from '@/components/common/Skeletons'
import { ApiSubjectCard } from '@/components/catalog/ApiCatalogCards'
import { ApiExamList, ApiPaginationControls } from '@/components/exams/ApiExamList'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NotFoundContent } from './NotFoundPage'

export default function SubjectPage() {
  const { fieldSlug = '', specSlug = '', subjectSlug = '' } = useParams()
  const { t } = useTranslation()
  const lang = useLang()
  const fields = useFields()
  const field = fields.data?.find(item => item.slug === fieldSlug)
  const specs = useSpecializations(fieldSlug, Boolean(field))
  const spec = specs.data?.find(item => item.slug === specSlug)
  const subjects = useSubjects({ field: fieldSlug, specialization: specSlug }, Boolean(field && spec))
  const subject = subjects.data?.find(item => item.slug === subjectSlug)
  useDocumentTitle(subject ? getLocalizedName(subject, lang) : t('spec.subjectsTitle'))
  return <ApiQueryGate queries={[fields]} fallback={<ExplorerSkeleton />}>
    {!field ? <NotFoundContent title={t('apiPages.fieldNotFound')} /> :
      <ApiQueryGate queries={[specs]} fallback={<ExplorerSkeleton />}>
        {!spec ? <NotFoundContent title={t('notFound.specialization')} /> :
          <ApiQueryGate queries={[subjects]} fallback={<ExplorerSkeleton />}>
            {!subject ? <NotFoundContent title={t('notFound.subject')} /> :
              <SubjectContent key={JSON.stringify([field.id, spec.id, subject.id])} field={field} spec={spec} subject={subject}
                siblings={(subjects.data ?? []).filter(item => item.id !== subject.id)} />}
          </ApiQueryGate>}
      </ApiQueryGate>}
  </ApiQueryGate>
}

function SubjectContent({ field, spec, subject, siblings }: { field: ApiField; spec: ApiSpecialization; subject: ApiSubject; siblings: ApiSubject[] }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [input, setInput] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const exams = useExams({ field: field.slug, specialization: spec.slug, subject: subject.slug, q, page, limit: 20, sort: 'year' })
  return <>
    <PageHeader breadcrumbs={[
      { label: t('nav.home'), to: '/' }, { label: t('apiPages.fields'), to: '/fields' },
      { label: getLocalizedName(field, lang), to: fieldPath(field.slug) },
      { label: getLocalizedName(spec, lang), to: specializationPath(field.slug, spec.slug) },
      { label: getLocalizedName(subject, lang) },
    ]} title={getLocalizedName(subject, lang)} description={subject.description ?? t('subject.description', { spec: getLocalizedName(spec, lang) })}
      meta={<MetaItem icon={<FileText />}>{t('common.papers', { count: subject._count.exams })}</MetaItem>} />
    <Container className="py-8">
      <form className="flex gap-2" onSubmit={e => { e.preventDefault(); setQ(input.trim()); setPage(1) }}>
        <Input type="search" value={input} maxLength={100} onChange={e => setInput(e.target.value)} placeholder={t('subject.searchPlaceholder', { subject: getLocalizedName(subject, lang) })} aria-label={t('search.label')} />
        <Button type="submit">{t('search.submit')}</Button>
        {q && <Button type="button" variant="outline" onClick={() => { setInput(''); setQ(''); setPage(1) }}>{t('search.clear')}</Button>}
      </form>
      <ApiQueryGate queries={[exams]} fallback={<ExplorerSkeleton />}>
        {exams.data?.data.length ? <>
          <p aria-live="polite" className="mt-5 text-sm text-muted-foreground">{t('common.papers', { count: exams.data.pagination.total })}</p>
          <ApiExamList exams={exams.data.data} /><ApiPaginationControls pagination={exams.data.pagination} onPage={setPage} />
        </> : <EmptyState className="mt-6" icon={FileQuestion} title={t(q ? 'explorer.empty.title' : 'subject.empty.title')}
          description={q ? t('explorer.empty.body') : t('subject.empty.body', { subject: getLocalizedName(subject, lang) })}
          actions={<Button asChild variant="outline"><Link to={specializationPath(field.slug, spec.slug)}>{t('subject.empty.back', { spec: getLocalizedName(spec, lang) })}</Link></Button>} />}
      </ApiQueryGate>
      {siblings.length > 0 && <section className="mt-14 border-t pt-8">
        <h2 className="text-lg font-semibold">{t('subject.relatedTitle', { spec: getLocalizedName(spec, lang) })}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{siblings.map(item => <ApiSubjectCard key={item.id} subject={item} field={field.slug} specialization={spec.slug} />)}</div>
      </section>}
    </Container>
  </>
}
