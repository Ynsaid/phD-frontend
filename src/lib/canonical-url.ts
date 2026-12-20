const SITE_ORIGIN = 'https://phdalgeria.space'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const TRACKING = new Set([
  'fbclid', 'gclid', 'dclid', 'msclkid', 'ttclid', 'igshid',
  'gbraid', 'wbraid', '_gl', 'mc_cid', 'mc_eid',
])

/** Only describe recognized public route patterns. Record existence is checked separately. */
function isPublicPath(pathname: string) {
  if (pathname === '/') return true
  const pieces = pathname.slice(1).split('/')
  switch (pieces[0]) {
    case 'exams': return pieces.length === 1 || (pieces.length === 2 && UUID.test(pieces[1]))
    case 'fields': return pieces.length >= 1 && pieces.length <= 4
    case 'universities':
    case 'about': return pieces.length === 1
    default: return false
  }
}

/** Preserve query parameters that might change content, pagination or result order. */
export function getCanonicalUrl(pathname: string, search = ''): string | null {
  if (!pathname.startsWith('/') || pathname.includes('//') || /[\\?#]/.test(pathname)) return null
  const cleanPath = pathname.replace(/\/+$/, '') || '/'
  if (!isPublicPath(cleanPath)) return null
  if (cleanPath.split('/').some(piece => /^(?:\.|%2e){1,2}$/i.test(piece))) return null

  const params = new URLSearchParams(search)
  const keys: string[] = []
  params.forEach((_, key) => keys.push(key))
  for (const key of keys) {
    const lower = key.toLowerCase()
    if (lower.startsWith('utm_') || TRACKING.has(lower)) params.delete(key)
  }

  // These two explicit values are the current ApiBrowsePage defaults.
  if (cleanPath === '/exams') {
    if (params.getAll('page').length === 1 && params.get('page') === '1') params.delete('page')
    if (params.getAll('sort').length === 1 && params.get('sort') === 'year') params.delete('sort')
  }
  params.sort()

  // Assign path to a fixed trusted origin instead of accepting an arbitrary URL.
  const canonical = new URL(SITE_ORIGIN)
  canonical.pathname = cleanPath
  canonical.search = params.toString()
  canonical.hash = ''
  if (canonical.pathname !== cleanPath && !isPublicPath(canonical.pathname)) return null
  return canonical.href
}
