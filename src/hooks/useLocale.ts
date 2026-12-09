import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import type { Lang, Localized } from '@/data/types'

export function useLang(): Lang {
  const { i18n } = useTranslation()
  const lang = (i18n.resolvedLanguage ?? i18n.language) as Lang
  return lang === 'ar' || lang === 'fr' ? lang : 'en'
}

/** Returns a function that picks the current-language value from a localized record. */
export function useLocalize() {
  const lang = useLang()
  return useCallback((value: Localized | undefined) => (value ? value[lang] || value.en || value.fr : ''), [lang])
}
