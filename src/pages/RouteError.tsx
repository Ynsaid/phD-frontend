import { RefreshCw, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/common/EmptyState'

/** Last-resort boundary: keeps the app usable if a page throws (e.g. a chunk fails to load offline). */
export default function RouteError() {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <EmptyState
        className="w-full max-w-lg"
        icon={TriangleAlert}
        tone="warning"
        title={t('errors.route.title')}
        description={t('errors.route.body')}
        actions={
          <>
            <Button onClick={() => window.location.reload()}>
              <RefreshCw />
              {t('errors.route.reload')}
            </Button>
            <Button variant="outline" onClick={() => window.location.assign(import.meta.env.BASE_URL)}>
              {t('nav.home')}
            </Button>
          </>
        }
      />
    </div>
  )
}
