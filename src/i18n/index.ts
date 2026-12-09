import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { readStorage, writeStorage } from '@/lib/storage'
import type { Lang } from '@/data/types'
import en from './locales/en'
import fr from './locales/fr'
import ar from './locales/ar'

export const LANGUAGES: Array<{ code: Lang; label: string; short: string }> = [
  { code: 'fr', label: 'Français', short: 'FR' },
  { code: 'ar', label: 'العربية', short: 'ع' },
  { code: 'en', label: 'English', short: 'EN' },
]

const SUPPORTED: Lang[] = ['en', 'fr', 'ar']

function detectLanguage(): Lang {
  const saved = readStorage<string | null>('lang', null)
  if (saved && SUPPORTED.includes(saved as Lang)) return saved as Lang
  const browser = navigator.language?.slice(0, 2)
  // French is the most common language of instruction for Computer Science in Algeria.
  return browser === 'en' || browser === 'ar' ? browser : 'fr'
}

function applyDocumentLanguage(lng: string) {
  document.documentElement.lang = lng
  document.documentElement.dir = i18n.dir(lng)
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, fr: { translation: fr }, ar: { translation: ar } },
  lng: detectLanguage(),
  fallbackLng: 'en',
  supportedLngs: SUPPORTED,
  interpolation: { escapeValue: false },
})

applyDocumentLanguage(i18n.language)
i18n.on('languageChanged', (lng) => {
  applyDocumentLanguage(lng)
  writeStorage('lang', lng)
})

export default i18n
