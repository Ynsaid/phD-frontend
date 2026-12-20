import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { getCanonicalUrl } from '@/lib/canonical-url'
import { shouldNoIndexRoute } from '@/lib/indexing-policy'
import { buildBreadcrumbs, serializeJsonLd, type JsonLd } from '@/lib/structured-data'

type Crumb = { label: string; to?: string }
type Kind = 'website' | 'breadcrumb' | 'exam'

export function useIndexableCanonical(): string | null {
  const { pathname, search } = useLocation()
  return shouldNoIndexRoute(pathname, search) ? null : getCanonicalUrl(pathname, search)
}

function isNoIndexDocument(): boolean {
  return Array.from(document.head.querySelectorAll<HTMLMetaElement>('meta[name="robots"], meta[name="googlebot"]'))
    .some(meta => /(?:^|[\s,])noindex(?:$|[\s,])/i.test(meta.content))
}

/** Own a single non-executable data block and remove it on route/content change. */
export function useStructuredData(kind: Kind, data: JsonLd | null): void {
  const serialized = data ? serializeJsonLd(data) : null
  useEffect(() => {
    if (!serialized) return
    const tag = document.createElement('script')
    tag.type = 'application/ld+json'
    tag.setAttribute('data-phd-jsonld', kind)
    tag.textContent = serialized

    const sync = () => {
      if (isNoIndexDocument()) {
        if (tag.isConnected) tag.remove()
      } else if (!tag.isConnected) {
        document.head.appendChild(tag)
      }
    }

    // Handles noindex owners mounted by NotFoundContent or route changes,
    // regardless of the order in which React runs sibling effects.
    const observer = new MutationObserver(sync)
    observer.observe(document.head, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ['name', 'content'],
    })
    sync()

    return () => {
      observer.disconnect()
      tag.remove()
    }
  }, [kind, serialized])
}

export function useBreadcrumbStructuredData(items: readonly Crumb[]): void {
  const canonical = useIndexableCanonical()
  useStructuredData('breadcrumb', buildBreadcrumbs(canonical, items))
}
