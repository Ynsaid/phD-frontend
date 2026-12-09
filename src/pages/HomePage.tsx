import { useMemo } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowRight, BookOpen, Building2, FileText, Layers } from 'lucide-react'
import { Button } from '@/components/ui/button'
import SpecializationCard from '@/components/catalog/SpecializationCard'
import CatalogGate from '@/components/common/CatalogGate'
import Container from '@/components/common/Container'
import SectionHeader, { SectionLink } from '@/components/common/SectionHeader'
import { HomeSectionsSkeleton } from '@/components/common/Skeletons'
import SpecIcon from '@/components/common/SpecIcon'
import ExamCard from '@/components/exams/ExamCard'
import SearchBox from '@/components/search/SearchBox'
import { useCatalog } from '@/data/CatalogProvider'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang, useLocalize } from '@/hooks/useLocale'
import { formatAcademicYear, formatNumber } from '@/lib/format'

export default function HomePage() {
  const { t } = useTranslation()
  useDocumentTitle(null)

  return (
    <>
      <section aria-labelledby="hero-title" className="relative isolate overflow-hidden border-b">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black_10%,transparent_80%)]"
        />
        <Container className="pb-10 pt-10 sm:pb-14 sm:pt-14 lg:pt-16">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-md border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-success" aria-hidden />
              {t('home.eyebrow')}
            </p>
            <h1 id="hero-title" className="mt-5 text-4xl font-semibold leading-[1.1] text-balance ltr:tracking-tight sm:text-5xl">
              {t('home.title')}
            </h1>
            <p className="mt-4 max-w-2xl text-base text-muted-foreground text-pretty sm:text-lg">{t('home.subtitle')}</p>
            <SearchBox variant="hero" className="mt-7 max-w-2xl" />
            <QuickLinks />
            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
              <Button asChild size="lg">
                <Link to="/exams">
                  <FileText />
                  {t('home.ctaBrowse')}
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/specializations">
                  {t('home.ctaSpecializations')}
                  <ArrowRight className="rtl:rotate-180" />
                </Link>
              </Button>
            </div>
          </div>
        </Container>
      </section>
      <CatalogGate fallback={<HomeSectionsSkeleton />}>
        <HomeSections />
      </CatalogGate>
    </>
  )
}

function QuickLinks() {
  const { t } = useTranslation()
  const L = useLocalize()
  const { status, data, index } = useCatalog()

  const links = useMemo(() => {
    if (status !== 'ready' || !index.publishedExams.length) return []
    const seenSpecs = new Set<string>()
    const subjects = [...data.subjects]
      .sort((a, b) => (index.examsBySubject.get(b.id)?.length ?? 0) - (index.examsBySubject.get(a.id)?.length ?? 0))
      .filter((s) => (seenSpecs.has(s.specializationId) ? false : (seenSpecs.add(s.specializationId), true)))
      .slice(0, 3)
    const topUni = [...data.universities].sort((a, b) => (index.examsByUniversity.get(b.id)?.length ?? 0) - (index.examsByUniversity.get(a.id)?.length ?? 0))[0]
    const latestYear = Math.max(...index.publishedExams.map((e) => e.year))
    return [
      ...subjects.map((s) => ({ key: s.id, label: L(s.name), to: `/specializations/${index.specById.get(s.specializationId)?.slug}/${s.slug}` })),
      ...(topUni ? [{ key: topUni.id, label: L(topUni.shortName), to: `/exams?uni=${topUni.id}` }] : []),
      { key: 'year', label: formatAcademicYear(latestYear), to: `/exams?year=${latestYear}` },
    ]
  }, [status, data, index, L])

  if (!links.length) return <div className="mt-4 h-8" aria-hidden />
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground">{t('home.try')}</span>
      {links.map((link) => (
        <Link
          key={link.key}
          to={link.to}
          className="inline-flex h-8 items-center rounded-md border bg-background px-2.5 text-[13px] text-foreground/80 transition-colors hover:border-foreground/20 hover:text-foreground"
        >
          {link.label}
        </Link>
      ))}
    </div>
  )
}

function HomeSections() {
  const { t } = useTranslation()
  const L = useLocalize()
  const lang = useLang()
  const { data, index } = useCatalog()

  const stats = [
    { icon: FileText, label: t('stats.papers'), value: index.publishedExams.length },
    { icon: Layers, label: t('stats.specializations'), value: data.specializations.length },
    { icon: BookOpen, label: t('stats.subjects'), value: data.subjects.length },
    { icon: Building2, label: t('stats.universities'), value: new Set(index.publishedExams.map((e) => e.universityId)).size },
  ]
  const recent = [...index.publishedExams].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, 5)
  const covered = data.subjects
    .map((subject) => ({ subject, count: index.examsBySubject.get(subject.id)?.length ?? 0 }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
  const universities = data.universities
    .map((university) => ({ university, count: index.examsByUniversity.get(university.id)?.length ?? 0 }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)

  return (
    <Container className="space-y-16 py-10 sm:space-y-20 sm:py-14">
      <section aria-label={t('stats.label')}>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-card px-5 py-4 sm:px-6 sm:py-5">
              <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                <stat.icon className="size-4" aria-hidden />
                {stat.label}
              </dt>
              <dd className="mt-1.5 text-2xl font-semibold tabular ltr:tracking-tight sm:text-3xl">{formatNumber(stat.value, lang)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2.5 text-xs text-muted-foreground">{t('stats.caption')}</p>
      </section>

      <section aria-labelledby="specs-heading">
        <SectionHeader id="specs-heading" title={t('home.specs.title')} description={t('home.specs.description')} action={<SectionLink to="/specializations" />} />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.specializations.map((spec) => (
            <SpecializationCard key={spec.id} spec={spec} />
          ))}
        </div>
      </section>

      <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
        <section aria-labelledby="recent-heading" className="min-w-0">
          <SectionHeader id="recent-heading" title={t('home.recent.title')} description={t('home.recent.description')} action={<SectionLink to="/exams?sort=added" />} />
          <ul className="mt-6 grid gap-3">
            {recent.map((exam) => (
              <li key={exam.id}>
                <ExamCard exam={exam} dense />
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="covered-heading">
          <SectionHeader id="covered-heading" title={t('home.covered.title')} description={t('home.covered.description')} />
          <ol className="mt-6 divide-y overflow-hidden rounded-xl border bg-card">
            {covered.map(({ subject, count }) => {
              const spec = index.specById.get(subject.specializationId)
              if (!spec) return null
              return (
                <li key={subject.id}>
                  <Link to={`/specializations/${spec.slug}/${subject.slug}`} className="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/60">
                    <SpecIcon icon={spec.icon} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{L(subject.name)}</span>
                      <span className="block truncate text-xs text-muted-foreground">{L(spec.name)}</span>
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular">{t('common.papers', { count })}</span>
                  </Link>
                </li>
              )
            })}
          </ol>
          <p className="mt-3 text-xs text-muted-foreground text-pretty">{t('home.covered.note')}</p>
        </section>
      </div>

      <section aria-labelledby="unis-heading">
        <SectionHeader id="unis-heading" title={t('home.universities.title')} description={t('home.universities.description')} action={<SectionLink to="/universities" />} />
        <ul className="mt-6 flex flex-wrap gap-2">
          {universities.map(({ university, count }) => (
            <li key={university.id}>
              <Link
                to={`/exams?uni=${university.id}`}
                title={L(university.name)}
                className="inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-3.5 text-sm font-medium transition-colors hover:border-foreground/20 hover:bg-accent/60"
              >
                <Building2 className="size-4 text-muted-foreground" aria-hidden />
                {L(university.shortName)}
                <span className="text-xs font-normal text-muted-foreground tabular">{count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </Container>
  )
}
