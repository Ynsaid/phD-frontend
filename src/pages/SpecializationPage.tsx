import type { ApiField, ApiSpecialization } from '@/api/types'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { BookOpen, FileText, Search, SearchX } from 'lucide-react'
import { useFields, useSpecializations, useSubjects } from '@/hooks/queries/useCatalog'
import { useExams } from '@/hooks/queries/useExams'
import { useLang } from '@/hooks/useLocale'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { getLocalizedName } from '@/lib/localization'
import { examsPath, fieldPath } from '@/lib/catalog-routes'
import { normalize, tokenize } from '@/lib/text'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Container from '@/components/common/Container'
import PageHeader, { MetaItem } from '@/components/common/PageHeader'
import ApiQueryGate from '@/components/common/ApiQueryGate'
import EmptyState from '@/components/common/EmptyState'
import { GridPageSkeleton } from '@/components/common/Skeletons'
import { ApiSubjectCard } from '@/components/catalog/ApiCatalogCards'
import { ApiExamList } from '@/components/exams/ApiExamList'
import SectionHeader, { SectionLink } from '@/components/common/SectionHeader'
import { NotFoundContent } from './NotFoundPage'

export default function SpecializationPage() {
  const { fieldSlug = '', specSlug = '' } = useParams()
  const { t } = useTranslation()
  const lang = useLang()
  const fields = useFields()
  const field = fields.data?.find(item => item.slug === fieldSlug)
  const specs = useSpecializations(fieldSlug, Boolean(field))
  const spec = specs.data?.find(item => item.slug === specSlug)
  useDocumentTitle(spec ? getLocalizedName(spec, lang) : t('nav.specializations'))
  return <ApiQueryGate queries={[fields]} fallback={<GridPageSkeleton />}>
    {!field ? <NotFoundContent title={t('apiPages.fieldNotFound')} /> :
      <ApiQueryGate queries={[specs]} fallback={<GridPageSkeleton />}>
        {!spec ? <NotFoundContent title={t('notFound.specialization')} /> :
          <SpecializationContent key={spec.id} field={field} spec={spec} />}
      </ApiQueryGate>}
  </ApiQueryGate>
}


function SpecializationContent({ field, spec }: { field: ApiField; spec: ApiSpecialization }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [query, setQuery] = useState('')
  const filters = { field: field.slug, specialization: spec.slug }
  const subjects = useSubjects(filters)
  const recent = useExams({ ...filters, sort: 'recent', limit: 3 })
  const tokens = tokenize(query)
  const visible = (subjects.data ?? []).filter(subject =>
    tokens.every(token => normalize([subject.name, subject.nameAr, subject.nameEn].filter(Boolean).join(' ')).includes(token)))
  return <>
    <PageHeader breadcrumbs={[
      { label: t('nav.home'), to: '/' }, { label: t('apiPages.fields'), to: '/fields' },
      { label: getLocalizedName(field, lang), to: fieldPath(field.slug) }, { label: getLocalizedName(spec, lang) },
    ]} title={getLocalizedName(spec, lang)} description={spec.description ?? ""}
      meta={<><MetaItem icon={<BookOpen />}>{t('common.subjects', { count: spec._count.subjects })}</MetaItem>
        {recent.data && <MetaItem icon={<FileText />}>{t('common.papers', { count: recent.data.pagination.total })}</MetaItem>}</>}
      actions={<Button asChild variant="outline"><Link to={examsPath(filters)}>{t('spec.allPapers')}</Link></Button>} />
    <Container className="py-8 sm:py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold">{t('spec.subjectsTitle')}</h2>
        <div className="relative sm:w-72"><Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('spec.searchSubjects')} aria-label={t('spec.searchSubjects')} className="ps-9" /></div>
      </div>
      <ApiQueryGate queries={[subjects]} fallback={<GridPageSkeleton />}>
        {visible.length ? <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map(subject => <ApiSubjectCard key={subject.id} subject={subject} field={field.slug} specialization={spec.slug} tokens={tokens} />)}
        </div> : <EmptyState className="mt-5" icon={SearchX} title={t('spec.noSubjects.title', { query })} description={t('spec.noSubjects.body')}
          actions={<Button variant="outline" onClick={() => setQuery('')}>{t('search.clear')}</Button>} />}
      </ApiQueryGate>
      <section className="mt-16">
        <SectionHeader id="specializationpage-1" title={t('spec.recentTitle')} action={<SectionLink to={examsPath({ ...filters, sort: 'recent' })} />} />
        <ApiQueryGate queries={[recent]} fallback={<p className="py-5 text-muted-foreground">{t('common.loading')}</p>}>
          {recent.data?.data.length ? <ApiExamList exams={recent.data.data} /> : <p className="mt-5 text-muted-foreground">{t('subject.noPapersYet')}</p>}
        </ApiQueryGate>
      </section>
    </Container>
  </>
}
