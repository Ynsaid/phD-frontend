const ORIGIN = 'https://phdalgeria.space'
const SITE_NAME = 'PhD.dz'
const CONTEXT = 'https://schema.org'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export type JsonLd = Record<string, unknown>
type Crumb = { label: string; to?: string }
type ExamResource = {
  id: string
  title: string
  description: string | null
  files: readonly { kind: string }[]
}

function validPath(path: string): boolean {
  if (['/', '/about', '/universities', '/fields', '/exams'].includes(path)) return true
  const parts = path.split('/')
  if (parts[0] !== '') return false
  if (parts[1] === 'exams') return parts.length === 3 && UUID.test(parts[2])
  return parts[1] === 'fields' && parts.length >= 3 && parts.length <= 5 &&
    parts.slice(2).every(p => p.length <= 100 && SLUG.test(p))
}

function publicCanonical(value: string | null): URL | null {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.origin === ORIGIN && !url.username && !url.password &&
      !url.hash && validPath(url.pathname) ? url : null
  } catch {
    return null
  }
}

function cleanText(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function buildWebsite(canonical: string | null): JsonLd | null {
  const url = publicCanonical(canonical)
  if (url?.pathname !== '/') return null
  return {
    '@context': CONTEXT,
    '@type': 'WebSite',
    '@id': ORIGIN + '/#website',
    name: SITE_NAME,
    url: ORIGIN + '/',
  }
}

export function buildBreadcrumbs(canonical: string | null, crumbs: readonly Crumb[]): JsonLd | null {
  const current = publicCanonical(canonical)
  if (!current || current.pathname === '/' || crumbs.length < 2) return null
  const list: JsonLd[] = []
  for (let index = 0; index < crumbs.length; index++) {
    const crumb = crumbs[index]
    if (!crumb) return null
    const name = cleanText(crumb.label)
    if (!name) return null
    let item: string
    if (index === crumbs.length - 1) {
      item = current.href
    } else {
      // Only actual, root-relative public links from the displayed breadcrumb.
      const to = crumb.to
      if (!to || !validPath(to)) return null
      item = ORIGIN + to
    }
    list.push({ '@type': 'ListItem', position: index + 1, name, item })
  }
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: list,
  }
}

export function buildExamResource(
  canonical: string | null,
  exam: ExamResource,
  subjectName: string,
): JsonLd | null {
  const current = publicCanonical(canonical)
  const title = cleanText(exam.title)
  if (!current || !UUID.test(exam.id) ||
      current.pathname.toLowerCase() !== '/exams/' + exam.id.toLowerCase() ||
      !title || !exam.files.some(file => file.kind === 'EXAM')) return null
  const description = cleanText(exam.description)
  const subject = cleanText(subjectName)
  return {
    '@context': CONTEXT,
    '@type': ['DigitalDocument', 'LearningResource'],
    '@id': current.href + '#exam-resource',
    url: current.href,
    mainEntityOfPage: { '@id': current.href },
    name: title,
    ...(description ? { description } : {}),
    ...(subject ? { about: { '@type': 'Thing', name: subject } } : {}),
    educationalLevel: 'Doctoral entrance',
    learningResourceType: 'Past examination paper',
    isPartOf: { '@id': ORIGIN + '/#website' },
  }
}

/** Safe JSON text; never create markup from API-supplied strings. */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}
