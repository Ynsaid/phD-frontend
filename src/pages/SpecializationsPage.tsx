import { Info, Layers } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import SpecializationCard from '@/components/catalog/SpecializationCard'
import CatalogGate from '@/components/common/CatalogGate'
import Container from '@/components/common/Container'
import EmptyState from '@/components/common/EmptyState'
import PageHeader from '@/components/common/PageHeader'
import { CardGridSkeleton } from '@/components/common/Skeletons'
import { useCatalog } from '@/data/CatalogProvider'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLocalize } from '@/hooks/useLocale'

export default function SpecializationsPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('specs.title'))
  return (
    <>
      <PageHeader breadcrumbs={[{ label: t('nav.home'), to: '/' }, { label: t('specs.title') }]} title={t('specs.title')} description={t('specs.description')} />
      <CatalogGate
        fallback={
          <Container className="py-10">
            <CardGridSkeleton />
          </Container>
        }
      >
        <SpecializationsContent />
      </CatalogGate>
    </>
  )
}

function SpecializationsContent() {
  const { t } = useTranslation()
  const L = useLocalize()
  const { data, index } = useCatalog()

  return (
    <Container className="space-y-16 py-8 sm:py-10">
      {data.fields.map((field) => {
        const specs = index.specsByField.get(field.id) ?? []
        return (
          <div key={field.id} className="space-y-12">
            <section aria-labelledby={`field-${field.id}`}>
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">{t('specs.field')}</p>
                  <h2 id={`field-${field.id}`} className="mt-1 text-xl font-semibold ltr:tracking-tight">
                    {L(field.name)}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">{L(field.description)}</p>
                </div>
                <p className="text-sm text-muted-foreground">{t('common.specializations', { count: specs.length })}</p>
              </div>
              {specs.length ? (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {specs.map((spec) => (
                    <SpecializationCard key={spec.id} spec={spec} />
                  ))}
                </div>
              ) : (
                <EmptyState className="mt-6" icon={Layers} title={t('specs.fieldEmpty.title')} description={t('specs.fieldEmpty.body')} />
              )}
            </section>

            {specs.length > 0 && (
              <section aria-labelledby={`index-${field.id}`}>
                <h2 id={`index-${field.id}`} className="text-lg font-semibold">
                  {t('specs.subjectIndex.title')}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{t('specs.subjectIndex.description')}</p>
                <div className="mt-6 grid gap-x-8 gap-y-8 rounded-xl border bg-card p-6 sm:grid-cols-2 lg:grid-cols-3">
                  {specs.map((spec) => (
                    <div key={spec.id}>
                      <h3 className="text-sm font-semibold">
                        <Link to={`/specializations/${spec.slug}`} className="rounded-sm hover:text-brand">
                          {L(spec.name)}
                        </Link>
                      </h3>
                      <ul className="mt-2.5 space-y-1">
                        {(index.subjectsBySpec.get(spec.id) ?? []).map((subject) => {
                          const count = index.examsBySubject.get(subject.id)?.length ?? 0
                          return (
                            <li key={subject.id}>
                              <Link
                                to={`/specializations/${spec.slug}/${subject.slug}`}
                                className="-mx-2 flex min-h-9 items-center justify-between gap-3 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
                              >
                                <span className="truncate">{L(subject.name)}</span>
                                <span className="text-xs tabular">{count}</span>
                              </Link>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )
      })}
      <p className="flex items-start gap-3 rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        {t('specs.moreFields')}
      </p>
    </Container>
  )
}
