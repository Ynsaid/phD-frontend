import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { getSeoMetadata } from '@/lib/seo-metadata'

export function useDocumentTitle(title?: string | null) {
  const { pathname } = useLocation()
  const { i18n } = useTranslation()
  const metadata = getSeoMetadata(pathname, i18n.resolvedLanguage || i18n.language || 'ar', title)

  useEffect(() => {
    document.title = metadata.title
    let description = document.head.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!description) {
      description = document.createElement('meta')
      description.name = 'description'
      document.head.appendChild(description)
    }
    description.content = metadata.description
  }, [metadata.title, metadata.description])
}
