import { useEffect } from 'react'

const BRAND = 'PhD.dz'

export function useDocumentTitle(title?: string | null) {
  useEffect(() => {
    document.title = title ? `${title} · ${BRAND}` : `${BRAND} — PhD entrance exam library`
  }, [title])
}
