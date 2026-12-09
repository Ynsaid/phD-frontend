import type { Lang } from '@/data/types'

const LOCALE_TAGS: Record<Lang, string> = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-DZ' }

export function localeTag(lang: Lang): string {
  return LOCALE_TAGS[lang] ?? 'en-GB'
}

export function formatNumber(value: number, lang: Lang): string {
  return new Intl.NumberFormat(localeTag(lang), { numberingSystem: 'latn' }).format(value)
}

export function formatCompact(value: number, lang: Lang): string {
  return new Intl.NumberFormat(localeTag(lang), { notation: 'compact', numberingSystem: 'latn' }).format(value)
}

export function formatBytes(bytes: number, lang: Lang): string {
  const mb = bytes / (1024 * 1024)
  const useMb = mb >= 1
  return new Intl.NumberFormat(localeTag(lang), {
    style: 'unit',
    unit: useMb ? 'megabyte' : 'kilobyte',
    unitDisplay: 'short',
    maximumFractionDigits: useMb ? 1 : 0,
    numberingSystem: 'latn',
  }).format(useMb ? mb : bytes / 1024)
}

export function formatDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(localeTag(lang), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    numberingSystem: 'latn',
  }).format(new Date(iso))
}

/** Academic years start in autumn: 2023 → "2023–2024". */
export function formatAcademicYear(startYear: number): string {
  return `${startYear}–${startYear + 1}`
}

export function formatAcademicYearShort(startYear: number): string {
  return `${startYear}–${String(startYear + 1).slice(2)}`
}

export function formatYearRange(years: number[]): string | null {
  if (!years.length) return null
  const min = Math.min(...years)
  const max = Math.max(...years)
  return min === max ? formatAcademicYear(min) : `${min}–${max + 1}`
}
