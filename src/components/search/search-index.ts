import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { useCatalog } from '@/data/CatalogProvider'
import type { CatalogIndex } from '@/data/selectors'
import type { CatalogData, Localized } from '@/data/types'
import { useLocalize } from '@/hooks/useLocale'
import { formatAcademicYear } from '@/lib/format'
import { normalize, tokenize } from '@/lib/text'

export type SearchKind = 'subject' | 'specialization' | 'exam' | 'university' | 'year'

export interface SearchEntry {
  key: string
  kind: SearchKind
  label: string
  sublabel?: string
  meta?: string
  href: string
  /** Language of the label when it is an original document title. */
  lang?: string
  labelNorm: string
  haystack: string
  weight: number
}

export interface SearchGroup {
  kind: SearchKind
  items: SearchEntry[]
}

const KIND_ORDER: SearchKind[] = ['subject', 'specialization', 'exam', 'university', 'year']
const LIMITS: Record<SearchKind, number> = { subject: 5, specialization: 3, exam: 5, university: 3, year: 2 }
const KIND_BONUS: Record<SearchKind, number> = { specialization: 8, subject: 7, university: 5, year: 4, exam: 0 }

const all = (value: Localized) => Object.values(value)

export function buildSearchEntries(data: CatalogData, index: CatalogIndex, L: (v: Localized) => string, t: TFunction): SearchEntry[] {
  const entries: SearchEntry[] = []

  for (const spec of data.specializations) {
    const count = index.examsBySpec.get(spec.id)?.length ?? 0
    const field = index.fieldById.get(spec.fieldId)
    entries.push({
      key: `spec-${spec.id}`,
      kind: 'specialization',
      label: L(spec.name),
      sublabel: field ? L(field.name) : undefined,
      meta: t('common.papers', { count }),
      href: `/specializations/${spec.slug}`,
      labelNorm: normalize(L(spec.name)),
      haystack: normalize(all(spec.name).join(' | ')),
      weight: count,
    })
  }

  for (const subject of data.subjects) {
    const spec = index.specById.get(subject.specializationId)
    if (!spec) continue
    const count = index.examsBySubject.get(subject.id)?.length ?? 0
    entries.push({
      key: `subject-${subject.id}`,
      kind: 'subject',
      label: L(subject.name),
      sublabel: L(spec.name),
      meta: t('common.papers', { count }),
      href: `/specializations/${spec.slug}/${subject.slug}`,
      labelNorm: normalize(L(subject.name)),
      haystack: normalize([...all(subject.name), ...subject.aliases].join(' | ')),
      weight: count,
    })
  }

  for (const exam of index.publishedExams) {
    const subject = index.subjectById.get(exam.subjectId)
    const uni = index.uniById.get(exam.universityId)
    if (!subject || !uni) continue
    entries.push({
      key: `exam-${exam.id}`,
      kind: 'exam',
      label: exam.title,
      lang: exam.language,
      sublabel: `${L(uni.shortName)} · ${formatAcademicYear(exam.year)} · ${L(subject.name)}`,
      href: `/exams/${exam.id}`,
      labelNorm: normalize(exam.title),
      haystack: index.examHaystack.get(exam.id) ?? '',
      weight: 0,
    })
  }

  for (const uni of data.universities) {
    const count = index.examsByUniversity.get(uni.id)?.length ?? 0
    entries.push({
      key: `uni-${uni.id}`,
      kind: 'university',
      label: L(uni.name),
      sublabel: `${L(uni.shortName)} · ${L(uni.city)}`,
      meta: t('common.papers', { count }),
      href: `/exams?uni=${uni.id}`,
      labelNorm: normalize(L(uni.name)),
      haystack: normalize([...all(uni.name), ...all(uni.shortName), ...all(uni.city)].join(' | ')),
      weight: count,
    })
  }

  for (const year of data.academicYears) {
    const count = index.publishedExams.filter((e) => e.year === year).length
    if (!count) continue
    entries.push({
      key: `year-${year}`,
      kind: 'year',
      label: formatAcademicYear(year),
      sublabel: t('search.academicYear'),
      meta: t('common.papers', { count }),
      href: `/exams?year=${year}`,
      labelNorm: normalize(formatAcademicYear(year)),
      haystack: normalize(`${year} ${year + 1}`),
      weight: count,
    })
  }

  return entries
}

export function searchEntries(entries: SearchEntry[], query: string): SearchGroup[] {
  const tokens = tokenize(query)
  if (!tokens.length) return []
  const full = tokens.join(' ')
  const buckets = new Map<SearchKind, Array<{ entry: SearchEntry; score: number }>>()

  for (const entry of entries) {
    if (!tokens.every((token) => entry.haystack.includes(token))) continue
    let score = 10
    if (entry.labelNorm === full) score = 120
    else if (entry.labelNorm.startsWith(full)) score = 100
    else if ((' ' + entry.labelNorm).includes(' ' + tokens[0])) score = 70
    else if (tokens.every((token) => entry.labelNorm.includes(token))) score = 50
    else if ((' ' + entry.haystack).includes(' ' + tokens[0])) score = 30
    score += KIND_BONUS[entry.kind] + Math.min(entry.weight, 20) / 10
    const bucket = buckets.get(entry.kind) ?? []
    bucket.push({ entry, score })
    buckets.set(entry.kind, bucket)
  }

  return [...buckets.entries()]
    .map(([kind, items]) => {
      items.sort((a, b) => b.score - a.score)
      return { kind, top: items[0].score, items: items.slice(0, LIMITS[kind]).map((i) => i.entry) }
    })
    .sort((a, b) => b.top - a.top || KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind))
    .map(({ kind, items }) => ({ kind, items }))
}

export function useSearchEntries(): SearchEntry[] {
  const { data, index, status } = useCatalog()
  const L = useLocalize()
  const { t } = useTranslation()
  return useMemo(() => (status === 'ready' ? buildSearchEntries(data, index, L, t) : []), [status, data, index, L, t])
}
