import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowRight, BookOpen, Building2, FileText, Layers, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Container from '@/components/common/Container'
import SectionHeader, { SectionLink } from '@/components/common/SectionHeader'
import { HomeSectionsSkeleton } from '@/components/common/Skeletons'
import ApiQueryGate from '@/components/common/ApiQueryGate'
import { FieldCard } from '@/components/catalog/ApiCatalogCards'
import { ApiExamList } from '@/components/exams/ApiExamList'
import { useFields, useSpecializations, useSubjects, useUniversities } from '@/hooks/queries/useCatalog'
import { useExams } from '@/hooks/queries/useExams'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang } from '@/hooks/useLocale'
import { getLocalizedName } from '@/lib/localization'
import { examsPath } from '@/lib/catalog-routes'
import { formatNumber } from '@/lib/format'

export default function HomePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  useDocumentTitle(null)
  return <>
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden border-b">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black_10%,transparent_80%)]" />
      <Container className="pb-10 pt-10 sm:pb-14 sm:pt-14 lg:pt-16">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-md border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground"><span className="size-1.5 rounded-full bg-success" aria-hidden />{t('home.eyebrow')}</p>
          <h1 id="hero-title" className="mt-5 text-4xl font-semibold leading-[1.1] text-balance ltr:tracking-tight sm:text-5xl">{t('home.title')}</h1>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground text-pretty sm:text-lg">{t('home.subtitle')}</p>
          <form className="mt-7 flex max-w-2xl gap-2" onSubmit={e => { e.preventDefault(); navigate(examsPath({ q: query.trim() })) }}>
            <Input className="h-12" type="search" maxLength={100} value={query} onChange={e => setQuery(e.target.value)} placeholder={t('browse.searchPlaceholder')} aria-label={t('search.label')} />
            <Button type="submit" size="lg"><Search />{t('search.submit')}</Button>
          </form>
          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            <Button asChild size="lg"><Link to="/exams"><FileText />{t('home.ctaBrowse')}</Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/fields">{t('apiPages.fields')}<ArrowRight className="rtl:rotate-180" /></Link></Button>
          </div>
        </div>
      </Container>
    </section>
    <HomeSections />
  </>
}

function HomeSections() {
  const { t } = useTranslation()
  const lang = useLang()
  const fields = useFields()
  const specs = useSpecializations()
  const subjects = useSubjects()
  const universities = useUniversities()
  const recent = useExams({ sort: 'recent', limit: 5 })
  const stats = [
    { icon: FileText, label: t('stats.papers'), value: recent.data?.pagination.total },
    { icon: Layers, label: t('stats.specializations'), value: specs.data?.length },
    { icon: BookOpen, label: t('stats.subjects'), value: subjects.data?.length },
    { icon: Building2, label: t('stats.universities'), value: universities.data?.length },
  ]
  return <Container className="space-y-16 py-10 sm:space-y-20 sm:py-14">
    <section aria-label={t('stats.label')}>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
        {stats.map(stat => <div key={stat.label} className="bg-card px-5 py-4 sm:px-6 sm:py-5">
          <dt className="flex items-center gap-2 text-sm text-muted-foreground"><stat.icon className="size-4" aria-hidden />{stat.label}</dt>
          <dd className="mt-1.5 text-2xl font-semibold tabular sm:text-3xl">{stat.value === undefined ? '—' : formatNumber(stat.value, lang)}</dd>
        </div>)}
      </dl>
    </section>
    <section>
      <SectionHeader id="homepage-1" title={t('apiPages.fields')} description={t('apiPages.fieldsDescription')} action={<SectionLink to="/fields" />} />
      <ApiQueryGate queries={[fields, specs]} fallback={<HomeSectionsSkeleton />}>
        {fields.data?.length ? <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{fields.data.map(field => <FieldCard key={field.id} field={field} count={specs.data?.filter(spec => spec.field.id === field.id).length} />)}</div> : <p className="mt-5 text-muted-foreground">{t('apiPages.noFields')}</p>}
      </ApiQueryGate>
    </section>
    <section>
      <SectionHeader id="homepage-2" title={t('home.recent.title')} description={t('home.recent.description')} action={<SectionLink to={examsPath({ sort: 'recent' })} />} />
      <ApiQueryGate queries={[recent]} fallback={<p className="py-5">{t('common.loading')}</p>}>
        {recent.data?.data.length ? <ApiExamList exams={recent.data.data} /> : <p className="mt-5 text-muted-foreground">{t('subject.noPapersYet')}</p>}
      </ApiQueryGate>
    </section>
    <section>
      <SectionHeader id="homepage-3" title={t('home.covered.title')} description={t('home.covered.description')} />
      <ApiQueryGate queries={[subjects]} fallback={<p className="py-5">{t('common.loading')}</p>}>
        <ul className="mt-6 divide-y overflow-hidden rounded-xl border bg-card">{[...(subjects.data ?? [])].filter(s => s._count.exams > 0).sort((a,b) => b._count.exams - a._count.exams).slice(0,6).map(s => <li key={s.id}><Link to={examsPath({ subject: s.slug })} className="flex items-center justify-between gap-3 p-4 text-sm hover:bg-accent"><span>{getLocalizedName(s, lang)}</span><span className="text-muted-foreground">{t('common.papers', { count: s._count.exams })}</span></Link></li>)}</ul>
      </ApiQueryGate>
    </section>
    <section>
      <SectionHeader id="homepage-4" title={t('home.universities.title')} description={t('home.universities.description')} action={<SectionLink to="/universities" />} />
      <ApiQueryGate queries={[universities]} fallback={<p>{t('common.loading')}</p>}>
        <ul className="mt-6 flex flex-wrap gap-2">{(universities.data ?? []).map(u => <li key={u.id}><Link to={examsPath({ university: u.slug })} className="inline-flex min-h-10 items-center gap-2 rounded-lg border bg-card px-3.5 text-sm hover:bg-accent"><Building2 className="size-4" />{getLocalizedName(u, lang)}<span className="text-muted-foreground">{u._count.exams}</span></Link></li>)}</ul>
      </ApiQueryGate>
    </section>
  </Container>
}
