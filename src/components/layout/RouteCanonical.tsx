import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { getCanonicalUrl } from '@/lib/canonical-url'

/** A single canonical owner for all routes, including admin/unknown navigation. */
export default function RouteCanonical() {
  const { pathname, search } = useLocation()
  const href = getCanonicalUrl(pathname, search)

  useEffect(() => {
    // Initial SPA HTML intentionally contains no fixed canonical.
    document.head.querySelectorAll('link[rel="canonical"]').forEach(link => link.remove())
    if (!href) return

    const link = document.createElement('link')
    link.rel = 'canonical'
    link.href = href
    document.head.appendChild(link)

    return () => link.remove()
  }, [href])

  return null
}
