import type { ReactNode } from 'react'
import { RefreshCw, WifiOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import Container from './Container'
import EmptyState from './EmptyState'

type QueryState = { isPending: boolean; isError: boolean; refetch: () => Promise<unknown> }

export default function ApiQueryGate({ queries, fallback, children }: {
  queries: QueryState[]
  fallback: ReactNode
  children: ReactNode
}) {
  const { t } = useTranslation()
  if (queries.some(q => q.isError)) {
    return <Container className="py-10">
      <EmptyState icon={WifiOff} tone="warning" title={t('errors.load.title')} description={t('errors.load.body')}
        actions={<Button onClick={() => { void Promise.all(queries.filter(q => q.isError).map(q => q.refetch())) }}><RefreshCw />{t('common.retry')}</Button>} />
    </Container>
  }
  if (queries.some(q => q.isPending)) return <>{fallback}</>
  return <>{children}</>
}
