import { getCanonicalUrl } from './canonical-url'

const FILTER_KEYS = ['field', 'specialization', 'subject', 'university', 'year', 'q', 'hasSolution']

export function shouldNoIndexRoute(pathname: string, search = ''): boolean {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (/^\/admin(?:\/|$)/i.test(path)) return true

  // Legacy catalog URLs may navigate to the corresponding current URL.
  // A missing target is handled by NotFoundContent instead.
  if (/^\/specializations(?:\/[^/]+){0,2}$/i.test(path)) return false

  if (!getCanonicalUrl(pathname, search)) return true

  if (path === '/exams') {
    const query = new URLSearchParams(search)
    if (FILTER_KEYS.some(key => Boolean(query.get(key)))) return true
    if (['recent', 'title'].includes(query.get('sort') ?? '')) return true
  }
  return false
}
