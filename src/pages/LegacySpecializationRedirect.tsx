import { Navigate, Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useSpecializations } from '@/hooks/queries/useCatalog'
import { useLang } from '@/hooks/useLocale'
import { getLocalizedName } from '@/lib/localization'
import { specializationPath, subjectPath } from '@/lib/catalog-routes'
import ApiQueryGate from '@/components/common/ApiQueryGate'
import Container from '@/components/common/Container'
import { GridPageSkeleton } from '@/components/common/Skeletons'
import { NotFoundContent } from './NotFoundPage'

export default function LegacySpecializationRedirect() {
  const { specSlug, subjectSlug } = useParams()
  const specs = useSpecializations()
  const { t } = useTranslation()
  const lang = useLang()
  const matches = (specs.data ?? []).filter(spec => spec.slug === specSlug)
  const path = (spec: (typeof matches)[number]) => subjectSlug ? subjectPath(spec.field.slug, spec.slug, subjectSlug) : specializationPath(spec.field.slug, spec.slug)
  return <ApiQueryGate queries={[specs]} fallback={<GridPageSkeleton />}>
    {matches.length === 1 ? <Navigate replace to={path(matches[0]!)} /> : matches.length === 0 ? <NotFoundContent title={t('notFound.specialization')} /> :
      <Container className="py-10"><h1 className="text-xl font-semibold">{t('apiPages.chooseField')}</h1><ul className="mt-5 space-y-3">{matches.map(spec => <li key={spec.id}><Link className="text-brand underline" to={path(spec)}>{getLocalizedName(spec, lang)} — {spec.field.name}</Link></li>)}</ul></Container>}
  </ApiQueryGate>
}
