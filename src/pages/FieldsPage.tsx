import { Layers } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useFields, useSpecializations } from '@/hooks/queries/useCatalog'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import ApiQueryGate from '@/components/common/ApiQueryGate'
import Container from '@/components/common/Container'
import PageHeader from '@/components/common/PageHeader'
import EmptyState from '@/components/common/EmptyState'
import { CardGridSkeleton } from '@/components/common/Skeletons'
import { FieldCard } from '@/components/catalog/ApiCatalogCards'

export default function FieldsPage() {
  const { t } = useTranslation()
  const fields = useFields()
  const specs = useSpecializations()
  useDocumentTitle(t('apiPages.fields'))
  return <>
    <PageHeader breadcrumbs={[{ label: t('nav.home'), to: '/' }, { label: t('apiPages.fields') }]} title={t('apiPages.fields')} description={t('apiPages.fieldsDescription')} />
    <Container className="py-10">
      <ApiQueryGate queries={[fields, specs]} fallback={<CardGridSkeleton />}>
        {fields.data?.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fields.data.map(field => <FieldCard key={field.id} field={field} count={specs.data?.filter(spec => spec.field.id === field.id).length} />)}
        </div> : <EmptyState icon={Layers} title={t('apiPages.noFields')} description={t('apiPages.fieldsDescription')} />}
      </ApiQueryGate>
    </Container>
  </>
}
