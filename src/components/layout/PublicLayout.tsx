import { Outlet } from 'react-router'
import { useTranslation } from 'react-i18next'
import SampleDataBanner from './SampleDataBanner'
import SiteHeader from './SiteHeader'
import SiteFooter from './SiteFooter'
import OfflineBanner from './OfflineBanner'

export default function PublicLayout() {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        {t('a11y.skip')}
      </a>
      <SampleDataBanner />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <SiteFooter />
      <OfflineBanner />
    </div>
  )
}
