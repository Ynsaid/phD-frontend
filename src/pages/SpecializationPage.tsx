import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { BookOpen, Building2, CalendarDays, FileText, Search, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import SubjectCard from '@/components/catalog/SubjectCard'
import CatalogGate from '@/components/common/CatalogGate'
import Container from '@/components/common/Container'
import EmptyState from '@/components/common/EmptyState'
import PageHeader, { MetaItem } from '@/components/common/PageHeader'
import SectionHeader, { SectionLink } from '@/components/common/SectionHeader'
import { GridPageSkeleton } from '@/components/common/Skeletons'
import SpecIcon from '@/components/common/SpecIcon'
import ExamCard from '@/components/exams/ExamCard'
import { useCatalog } from '@/data/CatalogProvider'
import { uniqueYears } from '@/data/selectors'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLocalize } from '@/hooks/useLocale'
import { formatYearRange } from '@/lib/format'
import { normalize, tokenize } from '@/lib/text'
import { NotFoundContent } from './NotFoundPage'

export default function SpecializationPage() {
  return (
    <CatalogGate fallback={<GridPageSkeleton />}>
      <SpecializationContent />
    </CatalogGate>
  )
}

function SpecializationContent() {
  const { specSlug } = useParams()
  const { t } = useTranslation()
  const L = useLocalize()
  const { data, index } = useCatalog()
  const [query, setQuery] = useState('')
  const spec = index.specBySlug.get(specSlug ?? '')
  useDocumentTitle(spec ? L(spec.name) : t('notFound.title'))

  const subjects = useMemo(() => {
    const list = spec ? (index.subjectsBySpec.get(spec.id) ?? []) : []
    return [...list].sort((a, b) => (index.examsBySubject.get(b.id)?.length ?? 0) - (index.examsBySubject.get(a.id)?.length ?? 0))
  }, [spec, index])
  const tokens = useMemo(() => tokenize(query), [query])
  const visibleSubjects = useMemo(
    () => subjects.filter((s) => tokens.every((tok) => normalize([...Object.values(s.name), ...s.aliases].join(' ')).includes(tok))),
    [subjects, tokens],
  )

  if (!spec) return <NotFoundContent title={t('notFound.specialization')} />

  const field = index.fieldById.get(spec.fieldId)
  const exams = index.examsBySpec.get(spec.id) ?? []
  const range = formatYearRange(uniqueYears(exams))
  const universities = new Set(exams.map((e) => e.universityId)).size
  const recent = [...exams].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, 3)
  const others = data.specializations.filter((s) => s.id !== spec.id)

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: t('nav.home'), to: '/' }, { label: field ? L(field.name) : t('nav.specializations'), to: '/specializations' }, { label: L(spec.name) }]}
        icon={<SpecIcon icon={spec.icon} size="lg" className="hidden sm:flex" />}
        title={L(spec.name)}
        description={L(spec.description)}
        meta={
          <>
            <MetaItem icon={<BookOpen />}>{t('common.subjects', { count: subjects.length })}</MetaItem>
            <MetaItem icon={<FileText />}>{t('common.papers', { count: exams.length })}</MetaItem>
            <MetaItem icon={<Building2 />}>{t('common.universities', { count: universities })}</MetaItem>
            {range && <MetaItem icon={<CalendarDays />}>{range}</MetaItem>}
          </>
        }
        actions={
          exams.length > 0 && (
            <Button asChild variant="outline">
              <Link to={`/exams?spec=${spec.id}`}>{t('spec.allPapers')}</Link>
            </Button>
          )
        }
      />
      <Container className="py-8 sm:py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold">{t('spec.subjectsTitle')}</h2>
          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('spec.searchSubjects')} aria-label={t('spec.searchSubjects')} className="h-11 ps-9 text-base sm:h-10 sm:text-sm" />
          </div>
        </div>

        {visibleSubjects.length ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleSubjects.map((subject) => (
              <SubjectCard key={subject.id} subject={subject} tokens={tokens} />
            ))}
          </div>
        ) : (
          <EmptyState
            className="mt-5"
            icon={SearchX}
            title={t('spec.noSubjects.title', { query })}
            description={t('spec.noSubjects.body')}
            actions={
              <>
                <Button variant="outline" onClick={() => setQuery('')}>
                  {t('search.clear')}
                </Button>
                <Button asChild>
                  <Link to={`/exams?q=${encodeURIComponent(query)}`}>{t('explorer.empty.searchEverywhere')}</Link>
                </Button>
              </>
            }
          />
        )}

        {recent.length > 0 && (
          <section aria-labelledby="spec-recent" className="mt-16">
            <SectionHeader id="spec-recent" title={t('spec.recentTitle')} action={<SectionLink to={`/exams?spec=${spec.id}&sort=added`} />} />
            <ul className="mt-5 grid gap-3">
              {recent.map((exam) => (
                <li key={exam.id}>
                  <ExamCard exam={exam} dense />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="spec-others" className="mt-16">
          <SectionHeader id="spec-others" title={t('spec.othersTitle')} />
          <ul className="mt-5 flex flex-wrap gap-2">
            {others.map((other) => (
              <li key={other.id}>
                <Link
                  to={`/specializations/${other.slug}`}
                  className="inline-flex h-11 items-center gap-2.5 rounded-lg border bg-card pe-3.5 ps-1.5 text-sm font-medium transition-colors hover:border-foreground/20 hover:bg-accent/60"
                >
                  <SpecIcon icon={other.icon} size="sm" />
                  {L(other.name)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </Container>
    </>
  )
}
