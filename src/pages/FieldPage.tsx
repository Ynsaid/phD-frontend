import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Layers } from 'lucide-react'
import { useFields, useSpecializations } from '@/hooks/queries/useCatalog'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang } from '@/hooks/useLocale'
import { getLocalizedName } from '@/lib/localization'
import ApiQueryGate from '@/components/common/ApiQueryGate'
import Container from '@/components/common/Container'
import PageHeader from '@/components/common/PageHeader'
import EmptyState from '@/components/common/EmptyState'
import { GridPageSkeleton } from '@/components/common/Skeletons'
import { ApiSpecializationCard } from '@/components/catalog/ApiCatalogCards'
import { NotFoundContent } from './NotFoundPage'

export default function FieldPage() {
  const { fieldSlug = '' } = useParams()
  const { t } = useTranslation()
  const lang = useLang()
  const fields = useFields()
  const field = fields.data?.find(item => item.slug === fieldSlug)
  const specs = useSpecializations(fieldSlug, Boolean(field))
  useDocumentTitle(field ? getLocalizedName(field, lang) : t('apiPages.fields'))
  return <ApiQueryGate queries={[fields]} fallback={<GridPageSkeleton />}>
    {!field ? <NotFoundContent title={t('apiPages.fieldNotFound')} /> : <>
      <PageHeader breadcrumbs={[{ label: t('nav.home'), to: '/' }, { label: t('apiPages.fields'), to: '/fields' }, { label: getLocalizedName(field, lang) }]} title={getLocalizedName(field, lang)} description={field.description ?? ""} />
      <Container className="py-10">
        <h2 className="mb-5 text-lg font-semibold">{t('nav.specializations')}</h2>
        <ApiQueryGate queries={[specs]} fallback={<GridPageSkeleton />}>
          {specs.data?.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {specs.data.map(spec => <ApiSpecializationCard key={spec.id} spec={spec} />)}
          </div> : <EmptyState icon={Layers} title={t('specs.fieldEmpty.title')} description={t('specs.fieldEmpty.body')} />}
        </ApiQueryGate>
      </Container>
    </>}
  </ApiQueryGate>
}
