import type { ReactNode } from 'react'
import { RefreshCw, WifiOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCatalog } from '@/data/CatalogProvider'
import { Button } from '@/components/ui/button'
import Container from './Container'
import EmptyState from './EmptyState'

/** Renders a skeleton while the catalog loads and an actionable error if it fails. */
export default function CatalogGate({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  const { status, retry } = useCatalog()
  const { t } = useTranslation()
  if (status === 'loading') return <>{fallback}</>
  if (status === 'error') {
    return (
      <Container className="py-16">
        <EmptyState
          icon={WifiOff}
          tone="warning"
          title={t('errors.load.title')}
          description={t('errors.load.body')}
          actions={
            <Button onClick={retry}>
              <RefreshCw />
              {t('common.retry')}
            </Button>
          }
        />
      </Container>
    )
  }
  return <>{children}</>
}
