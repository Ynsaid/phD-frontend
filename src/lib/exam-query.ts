import type { ExamPaper, Lang, Subject } from '@/data/types'
import { localeTag } from './format'
import { tokenize } from './text'

export type SortKey = 'year' | 'added' | 'downloads' | 'alpha'
export type ViewMode = 'list' | 'grid'
export type FacetKey = 'uni' | 'year' | 'spec' | 'subject' | 'available' | 'solution'

export interface ExamQuery {
  q: string
  uni: string[]
  year: number[]
  spec: string[]
  subject: string[]
  available: boolean
  solution: boolean
  sort: SortKey
  view: ViewMode
  show: number
}

export const PAGE_SIZE = 20
const SORTS: SortKey[] = ['year', 'added', 'downloads', 'alpha']

const list = (value: string | null) => (value ? value.split(',').filter(Boolean) : [])

export function parseExamQuery(params: URLSearchParams): ExamQuery {
  const sort = params.get('sort') as SortKey | null
  const show = Number(params.get('show'))
  return {
    q: params.get('q') ?? '',
    uni: list(params.get('uni')),
    year: list(params.get('year')).map(Number).filter(Number.isFinite),
    spec: list(params.get('spec')),
    subject: list(params.get('subject')),
    available: params.get('available') === '1',
    solution: params.get('solution') === '1',
    sort: sort && SORTS.includes(sort) ? sort : 'year',
    view: params.get('view') === 'grid' ? 'grid' : 'list',
    show: Number.isFinite(show) && show > PAGE_SIZE ? show : PAGE_SIZE,
  }
}

/** Only non-default values are written so shared URLs stay short and readable. */
export function serializeExamQuery(query: ExamQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (query.q.trim()) params.set('q', query.q.trim())
  if (query.uni.length) params.set('uni', query.uni.join(','))
  if (query.year.length) params.set('year', query.year.join(','))
  if (query.spec.length) params.set('spec', query.spec.join(','))
  if (query.subject.length) params.set('subject', query.subject.join(','))
  if (query.available) params.set('available', '1')
  if (query.solution) params.set('solution', '1')
  if (query.sort !== 'year') params.set('sort', query.sort)
  if (query.view !== 'list') params.set('view', query.view)
  if (query.show > PAGE_SIZE) params.set('show', String(query.show))
  return params
}

export interface FilterContext {
  haystack: Map<string, string>
  subjectById: Map<string, Subject>
}

/** Applies every active filter except `exclude`, which is how facet counts stay meaningful. */
export function filterExams(exams: ExamPaper[], query: ExamQuery, ctx: FilterContext, exclude?: FacetKey): ExamPaper[] {
  const tokens = tokenize(query.q)
  return exams.filter((exam) => {
    if (tokens.length) {
      const haystack = ctx.haystack.get(exam.id) ?? ''
      if (!tokens.every((token) => haystack.includes(token))) return false
    }
    if (exclude !== 'uni' && query.uni.length && !query.uni.includes(exam.universityId)) return false
    if (exclude !== 'year' && query.year.length && !query.year.includes(exam.year)) return false
    if (exclude !== 'subject' && query.subject.length && !query.subject.includes(exam.subjectId)) return false
    if (exclude !== 'spec' && query.spec.length) {
      const specId = ctx.subjectById.get(exam.subjectId)?.specializationId
      if (!specId || !query.spec.includes(specId)) return false
    }
    if (exclude !== 'available' && query.available && !exam.fileAvailable) return false
    if (exclude !== 'solution' && query.solution && !exam.hasSolution) return false
    return true
  })
}

export function sortExams(exams: ExamPaper[], sort: SortKey, lang: Lang): ExamPaper[] {
  const sorted = [...exams]
  const byAdded = (a: ExamPaper, b: ExamPaper) => b.addedAt.localeCompare(a.addedAt)
  switch (sort) {
    case 'added':
      return sorted.sort(byAdded)
    case 'downloads':
      return sorted.sort((a, b) => (b.downloadCount ?? -1) - (a.downloadCount ?? -1) || byAdded(a, b))
    case 'alpha': {
      const collator = new Intl.Collator(localeTag(lang), { sensitivity: 'base', numeric: true })
      return sorted.sort((a, b) => collator.compare(a.title, b.title))
    }
    default:
      return sorted.sort((a, b) => b.year - a.year || byAdded(a, b))
  }
}

function countBy(exams: ExamPaper[], key: (exam: ExamPaper) => string): Map<string, number> {
  const counts = new Map<string, number>()
  for (const exam of exams) {
    const k = key(exam)
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  return counts
}

export interface Facets {
  uni: Map<string, number>
  year: Map<string, number>
  spec: Map<string, number>
  subject: Map<string, number>
  available: number
  solution: number
}

export function computeFacets(exams: ExamPaper[], query: ExamQuery, ctx: FilterContext): Facets {
  return {
    uni: countBy(filterExams(exams, query, ctx, 'uni'), (e) => e.universityId),
    year: countBy(filterExams(exams, query, ctx, 'year'), (e) => String(e.year)),
    spec: countBy(filterExams(exams, query, ctx, 'spec'), (e) => ctx.subjectById.get(e.subjectId)?.specializationId ?? ''),
    subject: countBy(filterExams(exams, query, ctx, 'subject'), (e) => e.subjectId),
    available: filterExams(exams, query, ctx, 'available').filter((e) => e.fileAvailable).length,
    solution: filterExams(exams, query, ctx, 'solution').filter((e) => e.hasSolution).length,
  }
}

export function toggleValue<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value]
}
