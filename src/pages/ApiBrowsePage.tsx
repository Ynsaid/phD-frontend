import { useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { SearchX } from 'lucide-react'
import { useExams } from '@/hooks/queries/useExams'
import { useFields, useSpecializations, useSubjects, useUniversities } from '@/hooks/queries/useCatalog'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang } from '@/hooks/useLocale'
import { getLocalizedName } from '@/lib/localization'
import Container from '@/components/common/Container'
import PageHeader from '@/components/common/PageHeader'
import ApiQueryGate from '@/components/common/ApiQueryGate'
import EmptyState from '@/components/common/EmptyState'
import { ApiExamList, ApiPaginationControls } from '@/components/exams/ApiExamList'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'

// The search form and filters are already rendered. Only reserve one row
// of result cards while the API loads, instead of a second page header
// and five stacked list placeholders.
function BrowseResultsSkeleton() {
  const { t } = useTranslation()

  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{t('common.loading')}</span>
      <div aria-hidden="true">
        <Skeleton className="mt-5 h-5 w-28" />
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {['flex', 'hidden md:flex', 'hidden xl:flex'].map((visibility, i) => (
            <div
              key={i}
              className={`${visibility} min-h-24 items-start gap-4 rounded-xl border bg-card p-4`}
            >
              <Skeleton className="size-10 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function ApiBrowsePage() {
  const { t } = useTranslation()
  const lang = useLang()
  const [params, setParams] = useSearchParams()
  const field = params.get('field') || undefined
  const specialization = field ? params.get('specialization') || undefined : undefined
  const subject = params.get('subject') || undefined
  const university = params.get('university') || undefined
  const q = params.get('q')?.slice(0,100) || undefined
  const rawYear = params.get('year')
  const year = rawYear && /^\d{4}$/.test(rawYear) ? Number(rawYear) : undefined
  const rawPage = Number(params.get('page') ?? '1')
  const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 1000 ? rawPage : 1
  const rawSort = params.get('sort')
  const sort = rawSort === 'recent' || rawSort === 'title' ? rawSort : 'year'
  const hasSolution = params.get('hasSolution') === 'true' ? true : params.get('hasSolution') === 'false' ? false : undefined
  const fields = useFields()
  const specs = useSpecializations(field, Boolean(field))
  const subjects = useSubjects({ field, specialization })
  const universities = useUniversities()
  const exams = useExams({ field, specialization, subject, university, q, year, hasSolution, sort, page, limit: 20 })
  useDocumentTitle(t('browse.title'))

  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value); else next.delete(key)
    if (key !== 'page') next.delete('page')
    if (key === 'field') { next.delete('specialization'); next.delete('subject') }
    if (key === 'specialization') next.delete('subject')
    setParams(next)
  }
  const selectClass = 'h-10 w-full rounded-md border bg-background px-3 text-sm'
  return <>
    <PageHeader breadcrumbs={[{ label: t('nav.home'), to: '/' }, { label: t('browse.title') }]} title={t('browse.title')} description={t('browse.description')} />
    <Container className="py-8">
      <form key={q ?? ''} className="flex gap-2" onSubmit={e => { e.preventDefault(); update('q', String(new FormData(e.currentTarget).get('q') ?? '').trim()) }}>
        <Input name="q" defaultValue={q} type="search" maxLength={100} aria-label={t('search.label')} placeholder={t('browse.searchPlaceholder')} />
        <Button type="submit">{t('search.submit')}</Button>
      </form>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid gap-1 text-sm">{t('apiPages.fields')}<select className={selectClass} value={field ?? ''} onChange={e => update('field', e.target.value)}><option value="">{t('apiPages.all')}</option>{fields.data?.map(x => <option key={x.id} value={x.slug}>{getLocalizedName(x,lang)}</option>)}</select></label>
        <label className="grid gap-1 text-sm">{t('nav.specializations')}<select className={selectClass} disabled={!field || specs.isPending} value={specialization ?? ''} onChange={e => update('specialization', e.target.value)}><option value="">{t('apiPages.all')}</option>{specs.data?.map(x => <option key={x.id} value={x.slug}>{getLocalizedName(x,lang)}</option>)}</select></label>
        <label className="grid gap-1 text-sm">{t('spec.subjectsTitle')}<select className={selectClass} value={subject ?? ''} onChange={e => update('subject', e.target.value)}><option value="">{t('apiPages.all')}</option>{subjects.data?.map(x => <option key={x.id} value={x.slug}>{getLocalizedName(x,lang)}</option>)}</select></label>
        <label className="grid gap-1 text-sm">{t('nav.universities')}<select className={selectClass} value={university ?? ''} onChange={e => update('university', e.target.value)}><option value="">{t('apiPages.all')}</option>{universities.data?.map(x => <option key={x.id} value={x.slug}>{getLocalizedName(x,lang)}</option>)}</select></label>
        <label className="grid gap-1 text-sm">{t('apiPages.year')}<Input type="number" min={1900} max={2100} key={rawYear ?? ''} defaultValue={year} onBlur={e => { const v = e.target.value; if ((!v || /^\d{4}$/.test(v)) && v !== (rawYear ?? '')) update('year',v) }} /></label>
        <label className="grid gap-1 text-sm">{t('exam.solutionAvailable')}<select className={selectClass} value={hasSolution === undefined ? '' : String(hasSolution)} onChange={e => update('hasSolution', e.target.value)}><option value="">{t('apiPages.all')}</option><option value="true">{t('common.yes')}</option><option value="false">{t('common.no')}</option></select></label>
        <label className="grid gap-1 text-sm">{t('sort.label')}<select className={selectClass} value={sort} onChange={e => update('sort', e.target.value)}><option value="year">{t('sort.year')}</option><option value="recent">{t('sort.added')}</option><option value="title">{t('sort.alpha')}</option></select></label>
        <Button className="self-end" variant="outline" onClick={() => setParams({})}>{t('filters.clearAll')}</Button>
      </div>
      <div className="min-h-48">
        <ApiQueryGate queries={[fields, subjects, universities, ...(field ? [specs] : []), exams]} fallback={<BrowseResultsSkeleton />}>
          {exams.data?.data.length ? <>
            <p className="mt-5 text-sm text-muted-foreground" aria-live="polite">{t('common.papers', { count: exams.data.pagination.total })}</p>
            <ApiExamList exams={exams.data.data} /><ApiPaginationControls pagination={exams.data.pagination} onPage={p => update('page',String(p))} />
          </> : <EmptyState className="mt-6" icon={SearchX} title={t('explorer.empty.title')} description={t('explorer.empty.body')} actions={<Button variant="outline" onClick={() => setParams({})}>{t('filters.clearAll')}</Button>} />}
        </ApiQueryGate>
      </div>
    </Container>
  </>
}
