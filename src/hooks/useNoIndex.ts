import { useEffect } from 'react'

// Several components may request noindex at once. Maintain one owned tag;
// removing an error component must not remove the admin or filter directive.
const owners = new Set<symbol>()
let tag: HTMLMetaElement | null = null

function syncTag() {
  if (owners.size === 0) {
    tag?.remove()
    tag = null
    return
  }
  if (!tag?.isConnected) {
    tag = document.createElement('meta')
    tag.name = 'robots'
    tag.content = 'noindex, follow'
    tag.setAttribute('data-phd-noindex', '')
    document.head.appendChild(tag)
  }
}

export function useNoIndex(needed: boolean) {
  useEffect(() => {
    if (!needed) return
    const owner = Symbol()
    owners.add(owner)
    syncTag()
    return () => {
      owners.delete(owner)
      syncTag()
    }
  }, [needed])
}
