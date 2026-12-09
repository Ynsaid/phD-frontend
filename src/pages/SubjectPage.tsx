import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Building2, CalendarDays, CircleCheck, FileQuestion, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import SubjectCard from '@/components/catalog/SubjectCard'
import CatalogGate from '@/components/common/CatalogGate'
import Container from '@/components/common/Container'
import EmptyState from '@/components/common/EmptyState'
import PageHeader, { MetaItem } from '@/components/common/PageHeader'
import SectionHeader from '@/components/common/SectionHeader'
import { ExplorerSkeleton } from '@/components/common/Skeletons'
import ExamExplorer from '@/components/exams/ExamExplorer'
import { useCatalog } from '@/data/CatalogProvider'
import { uniqueYears } from '@/data/selectors'
import type { Subject } from '@/data/types'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLocalize } from '@/hooks/useLocale'
import { formatYearRange } from '@/lib/format'
import { NotFoundContent } from './NotFoundPage'

export default function SubjectPage() {
  return (
    <CatalogGate fallback={<ExplorerSkeleton />}>
      <SubjectContent />
    </CatalogGate>
  )
}

function SubjectContent() {
  const { specSlug, subjectSlug } = useParams()
  const { t } = useTranslation()
  const L = useLocalize()
  const { data, index } = useCatalog()
  const spec = index.specBySlug.get(specSlug ?? '')
  const subject = spec ? (index.subjectsBySpec.get(spec.id) ?? []).find((s) => s.slug === subjectSlug) : undefined
  useDocumentTitle(subject && spec ? `${L(subject.name)} — ${L(spec.name)}` : t('notFound.title'))

  if (!spec || !subject) return <NotFoundContent title={t('notFound.subject')} />

  const field = index.fieldById.get(spec.fieldId)
  const exams = index.examsBySubject.get(subject.id) ?? []
  const range = formatYearRange(uniqueYears(exams))
  const universities = new Set(exams.map((e) => e.universityId)).size
  const solutions = exams.filter((e) => e.hasSolution).length
  const siblings = (index.subjectsBySpec.get(spec.id) ?? []).filter((s) => s.id !== subject.id)
  const sameElsewhere = data.subjects.filter((s) => s.id !== subject.id && s.slug === subject.slug)
  const subjectHref = (s: Subject) => `/specializations/${index.specById.get(s.specializationId)?.slug}/${s.slug}`

  const related = siblings.length > 0 && (
    <nav aria-labelledby="related-subjects" className="mt-8 border-t pt-6">
      <h3 id="related-subjects" className="mb-1.5 px-2 text-xs font-semibold text-muted-foreground">
        {t('subject.relatedTitle', { spec: L(spec.name) })}
      </h3>
      <ul className="space-y-px">
        {siblings.map((s) => (
          <li key={s.id}>
            <Link to={subjectHref(s)} className="flex min-h-10 items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground">
              <span className="truncate">{L(s.name)}</span>
              <span className="text-xs tabular">{index.examsBySubject.get(s.id)?.length ?? 0}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )

  return (
    <>
      <PageHeader
        breadcrumbs={[
          { label: t('nav.home'), to: '/' },
          { label: field ? L(field.name) : t('nav.specializations'), to: '/specializations' },
          { label: L(spec.name), to: `/specializations/${spec.slug}` },
          { label: L(subject.name) },
        ]}
        title={L(subject.name)}
        description={t('subject.description', { spec: L(spec.name) })}
        meta={
          exams.length > 0 && (
            <>
              <MetaItem icon={<FileText />}>{t('common.papers', { count: exams.length })}</MetaItem>
              {range && <MetaItem icon={<CalendarDays />}>{range}</MetaItem>}
              <MetaItem icon={<Building2 />}>{t('common.universities', { count: universities })}</MetaItem>
              <MetaItem icon={<CircleCheck />}>{t('subject.withSolutions', { count: solutions })}</MetaItem>
            </>
          )
        }
      />

      {exams.length === 0 ? (
        <Container className="py-10">
          <EmptyState
            icon={FileQuestion}
            title={t('subject.empty.title')}
            description={t('subject.empty.body', { subject: L(subject.name) })}
            actions={
              <>
                <Button asChild>
                  <Link to={`/specializations/${spec.slug}`}>{t('subject.empty.back', { spec: L(spec.name) })}</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/about#contribute">{t('subject.empty.contribute')}</Link>
                </Button>
              </>
            }
          />
          {siblings.length > 0 && (
            <section aria-labelledby="subject-siblings" className="mt-14">
              <SectionHeader id="subject-siblings" title={t('subject.relatedTitle', { spec: L(spec.name) })} />
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {siblings.map((s) => (
                  <SubjectCard key={s.id} subject={s} />
                ))}
              </div>
            </section>
          )}
        </Container>
      ) : (
        <Container className="py-6 sm:py-8">
          <ExamExplorer
            key={subject.id}
            scopeSubjectId={subject.id}
            showTaxonomyFilters={false}
            searchPlaceholder={t('subject.searchPlaceholder', { subject: L(subject.name) })}
            sidebarExtra={related}
          />
          {(siblings.length > 0 || sameElsewhere.length > 0) && (
            <section aria-labelledby="subject-continue" className="mt-14 border-t pt-8 lg:hidden">
              <h2 id="subject-continue" className="text-base font-semibold">
                {t('subject.relatedTitle', { spec: L(spec.name) })}
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {siblings.map((s) => (
                  <li key={s.id}>
                    <Link to={subjectHref(s)} className="inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-3 text-sm font-medium hover:bg-accent/60">
                      {L(s.name)}
                      <span className="text-xs font-normal text-muted-foreground tabular">{index.examsBySubject.get(s.id)?.length ?? 0}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {sameElsewhere.length > 0 && (
            <p className="mt-8 text-sm text-muted-foreground">
              {t('subject.alsoIn')}{' '}
              {sameElsewhere.map((s, i) => (
                <span key={s.id}>
                  {i > 0 && ', '}
                  <Link to={subjectHref(s)} className="font-medium text-brand hover:underline">
                    {L(index.specById.get(s.specializationId)?.name)}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </Container>
      )}
    </>
  )
}
