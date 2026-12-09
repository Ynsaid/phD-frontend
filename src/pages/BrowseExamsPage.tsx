import { useTranslation } from 'react-i18next'
import CatalogGate from '@/components/common/CatalogGate'
import Container from '@/components/common/Container'
import PageHeader from '@/components/common/PageHeader'
import { ExplorerSkeleton } from '@/components/common/Skeletons'
import ExamExplorer from '@/components/exams/ExamExplorer'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export default function BrowseExamsPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('browse.title'))
  return (
    <>
      <PageHeader breadcrumbs={[{ label: t('nav.home'), to: '/' }, { label: t('browse.title') }]} title={t('browse.title')} description={t('browse.description')} />
      <CatalogGate fallback={<ExplorerSkeleton withHeader={false} />}>
        <Container className="py-6 sm:py-8">
          <ExamExplorer searchPlaceholder={t('browse.searchPlaceholder')} />
        </Container>
      </CatalogGate>
    </>
  )
}
