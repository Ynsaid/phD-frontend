import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowUpDown, LayoutGrid, LayoutList, Search, SearchX, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import EmptyState from '@/components/common/EmptyState'
import { useCatalog } from '@/data/CatalogProvider'
import { uniqueYears } from '@/data/selectors'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useExamQueryState } from '@/hooks/useExamQueryState'
import { useLang, useLocalize } from '@/hooks/useLocale'
import { computeFacets, filterExams, PAGE_SIZE, sortExams, type SortKey } from '@/lib/exam-query'
import { formatAcademicYear } from '@/lib/format'
import { tokenize } from '@/lib/text'
import { cn } from '@/lib/utils'
import ExamCard from './ExamCard'
import ExamFilterPanel from './ExamFilterPanel'

interface Props {
  /** Restrict results to one subject (subject page). */
  scopeSubjectId?: string
  showTaxonomyFilters?: boolean
  searchPlaceholder: string
  sidebarExtra?: ReactNode
}

interface Chip {
  key: string
  label: string
  onRemove: () => void
}

export default function ExamExplorer({ scopeSubjectId, showTaxonomyFilters = true, searchPlaceholder, sidebarExtra }: Props) {
  const { t } = useTranslation()
  const L = useLocalize()
  const lang = useLang()
  const { data, index } = useCatalog()
  const { query, update, clearFilters } = useExamQueryState()
  const [sheetOpen, setSheetOpen] = useState(false)

  const base = useMemo(
    () => (scopeSubjectId ? (index.examsBySubject.get(scopeSubjectId) ?? []) : index.publishedExams),
    [scopeSubjectId, index],
  )
  const ctx = useMemo(() => ({ haystack: index.examHaystack, subjectById: index.subjectById }), [index])

  // In-list search: typed text is debounced into the URL; external changes (chips, links) flow back.
  const [qInput, setQInput] = useState(query.q)
  const debouncedQ = useDebouncedValue(qInput, 250)
  const pushedQ = useRef(query.q)
  useEffect(() => {
    const next = debouncedQ.trim()
    if (next !== pushedQ.current) {
      pushedQ.current = next
      update({ q: next })
    }
  }, [debouncedQ, update])
  useEffect(() => {
    if (query.q !== pushedQ.current) {
      pushedQ.current = query.q
      setQInput(query.q)
    }
  }, [query.q])

  const filtered = useMemo(() => sortExams(filterExams(base, query, ctx), query.sort, lang), [base, query, ctx, lang])
  const facets = useMemo(() => computeFacets(base, query, ctx), [base, query, ctx])
  const tokens = useMemo(() => tokenize(query.q), [query.q])
  const visible = filtered.slice(0, query.show)
  const hasDownloadStats = base.some((e) => e.downloadCount !== null)

  const years = useMemo(() => uniqueYears(base), [base])
  const universities = useMemo(() => {
    const present = new Set(base.map((e) => e.universityId))
    return data.universities
      .filter((u) => present.has(u.id))
      .sort((a, b) => (facets.uni.get(b.id) ?? 0) - (facets.uni.get(a.id) ?? 0) || L(a.shortName).localeCompare(L(b.shortName)))
  }, [base, data.universities, facets.uni, L])
  const specializations = useMemo(() => {
    const present = new Set(base.map((e) => index.subjectById.get(e.subjectId)?.specializationId))
    return data.specializations.filter((s) => present.has(s.id))
  }, [base, data.specializations, index])
  const subjects = useMemo(() => {
    const present = new Set(base.map((e) => e.subjectId))
    return data.subjects.filter(
      (s) => present.has(s.id) && (!query.spec.length || query.spec.includes(s.specializationId) || query.subject.includes(s.id)),
    )
  }, [base, data.subjects, query.spec, query.subject])

  const chips: Chip[] = []
  if (query.q) chips.push({ key: 'q', label: `“${query.q}”`, onRemove: () => update({ q: '' }) })
  if (query.available) chips.push({ key: 'available', label: t('filters.downloadable'), onRemove: () => update({ available: false }) })
  if (query.solution) chips.push({ key: 'solution', label: t('filters.withSolution'), onRemove: () => update({ solution: false }) })
  query.year.forEach((y) => chips.push({ key: `y-${y}`, label: formatAcademicYear(y), onRemove: () => update({ year: query.year.filter((v) => v !== y) }) }))
  query.uni.forEach((id) => {
    const uni = index.uniById.get(id)
    chips.push({ key: `u-${id}`, label: uni ? L(uni.shortName) : id, onRemove: () => update({ uni: query.uni.filter((v) => v !== id) }) })
  })
  query.spec.forEach((id) => {
    const spec = index.specById.get(id)
    chips.push({ key: `s-${id}`, label: spec ? L(spec.name) : id, onRemove: () => update({ spec: query.spec.filter((v) => v !== id) }) })
  })
  query.subject.forEach((id) => {
    const subject = index.subjectById.get(id)
    chips.push({ key: `sub-${id}`, label: subject ? L(subject.name) : id, onRemove: () => update({ subject: query.subject.filter((v) => v !== id) }) })
  })
  const activeCount = chips.length

  const panel = (
    <ExamFilterPanel
      query={query}
      update={update}
      facets={facets}
      universities={universities}
      years={years}
      specializations={specializations}
      subjects={subjects}
      showTaxonomy={showTaxonomyFilters}
    />
  )

  return (
    <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-10 xl:gap-12">
      <aside aria-label={t('filters.title')} className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pb-6 pe-1 [scrollbar-width:thin]">
          <div className="mb-4 flex h-8 items-center justify-between px-2">
            <h2 className="text-sm font-semibold">{t('filters.title')}</h2>
            {activeCount > 0 && (
              <button type="button" onClick={clearFilters} className="rounded-sm text-sm font-medium text-brand hover:underline">
                {t('filters.clearAll')}
              </button>
            )}
          </div>
          {panel}
          {sidebarExtra}
        </div>
      </aside>

      <section aria-labelledby="results-heading" className="min-w-0">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              type="search"
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              enterKeyHint="search"
              className="h-11 ps-9 pe-10 text-base sm:h-10 sm:text-sm"
            />
            {qInput && (
              <button
                type="button"
                onClick={() => setQInput('')}
                className="absolute end-1 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                aria-label={t('search.clear')}
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" className="h-11 flex-1 sm:h-10 sm:flex-none lg:hidden" onClick={() => setSheetOpen(true)}>
              <SlidersHorizontal />
              {t('filters.title')}
              {activeCount > 0 && <span className="min-w-5 rounded-full bg-primary px-1.5 text-[11px] font-semibold leading-5 text-primary-foreground tabular">{activeCount}</span>}
            </Button>
            <Select value={query.sort} onValueChange={(v) => update({ sort: v as SortKey })}>
              <SelectTrigger className="h-11 flex-1 sm:h-10 sm:w-52 sm:flex-none" aria-label={t('sort.label')}>
                <ArrowUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="year">{t('sort.year')}</SelectItem>
                <SelectItem value="added">{t('sort.added')}</SelectItem>
                <SelectItem value="downloads" disabled={!hasDownloadStats}>
                  {hasDownloadStats ? t('sort.downloads') : t('sort.downloadsUnavailable')}
                </SelectItem>
                <SelectItem value="alpha">{t('sort.alpha')}</SelectItem>
              </SelectContent>
            </Select>
            <div className="hidden items-center gap-0.5 rounded-md border bg-background p-0.5 sm:flex" role="group" aria-label={t('view.label')}>
              {(['list', 'grid'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={query.view === mode}
                  aria-label={t(`view.${mode}`)}
                  title={t(`view.${mode}`)}
                  onClick={() => update({ view: mode, show: query.show })}
                  className={cn(
                    'inline-flex size-8 items-center justify-center rounded-[6px] text-muted-foreground transition-colors hover:text-foreground',
                    query.view === mode && 'bg-accent text-foreground',
                  )}
                >
                  {mode === 'list' ? <LayoutList className="size-4" /> : <LayoutGrid className="size-4" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex min-h-8 flex-wrap items-center gap-2">
          <h2 id="results-heading" className="me-1 text-sm text-muted-foreground" aria-live="polite">
            {filtered.length === base.length
              ? t('explorer.results', { count: filtered.length })
              : t('explorer.resultsOf', { count: filtered.length, total: base.length })}
          </h2>
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              aria-label={t('filters.remove', { label: chip.label })}
              className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-md border bg-background pe-1.5 ps-2.5 text-[13px] font-medium transition-colors hover:border-foreground/20 hover:bg-accent"
            >
              <span className="truncate" dir="auto">
                {chip.label}
              </span>
              <X className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            </button>
          ))}
          {chips.length > 1 && (
            <Button variant="link" size="xs" className="px-1" onClick={clearFilters}>
              {t('filters.clearAll')}
            </Button>
          )}
        </div>

        <div className="mt-4">
          {filtered.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={t('explorer.empty.title')}
              description={query.q ? t('explorer.empty.bodyQuery', { query: query.q }) : t('explorer.empty.body')}
              actions={
                <>
                  <Button onClick={clearFilters}>{t('filters.clearAll')}</Button>
                  {scopeSubjectId && query.q && (
                    <Button variant="outline" asChild>
                      <Link to={`/exams?q=${encodeURIComponent(query.q)}`}>{t('explorer.empty.searchEverywhere')}</Link>
                    </Button>
                  )}
                </>
              }
            />
          ) : query.view === 'grid' ? (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((exam) => (
                <li key={exam.id}>
                  <ExamCard exam={exam} layout="grid" tokens={tokens} showSubject={!scopeSubjectId} />
                </li>
              ))}
            </ul>
          ) : (
            <ul className="grid gap-3">
              {visible.map((exam) => (
                <li key={exam.id}>
                  <ExamCard exam={exam} tokens={tokens} showSubject={!scopeSubjectId} />
                </li>
              ))}
            </ul>
          )}
        </div>

        {filtered.length > visible.length && (
          <div className="mt-8 flex flex-col items-center gap-3">
            <p className="text-sm text-muted-foreground">{t('explorer.showing', { shown: visible.length, total: filtered.length })}</p>
            <Button variant="outline" onClick={() => update({ show: query.show + PAGE_SIZE })}>
              {t('explorer.showMore')}
            </Button>
          </div>
        )}
      </section>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="lg:hidden">
          <div className="flex items-center border-b px-5 pb-3 pt-2">
            <SheetTitle>{t('filters.title')}</SheetTitle>
            <SheetDescription className="sr-only">{t('filters.description')}</SheetDescription>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5">{panel}</div>
          <div className="flex gap-2 border-t p-4 pb-safe">
            <Button variant="outline" className="h-11 flex-1" onClick={clearFilters} disabled={!activeCount}>
              {t('filters.clearAll')}
            </Button>
            <Button className="h-11 flex-[2]" onClick={() => setSheetOpen(false)}>
              {t('filters.showResults', { count: filtered.length })}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
