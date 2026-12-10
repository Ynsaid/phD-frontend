import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Building2, MapPin, Search, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import ApiQueryGate from '@/components/common/ApiQueryGate'
import Container from '@/components/common/Container'
import EmptyState from '@/components/common/EmptyState'
import Highlight from '@/components/common/Highlight'
import PageHeader from '@/components/common/PageHeader'
import { CardGridSkeleton } from '@/components/common/Skeletons'
import { useUniversities } from '@/hooks/queries/useCatalog'
import { getLocalizedName } from '@/lib/localization'
import { examsPath } from '@/lib/catalog-routes'
import type { ApiUniversity } from '@/api/types'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang } from '@/hooks/useLocale'
import { normalize, tokenize } from '@/lib/text'

export default function UniversitiesPage() {
  const { t } = useTranslation()
  const universities = useUniversities()
  useDocumentTitle(t('universities.title'))
  return (
    <>
      <PageHeader breadcrumbs={[{ label: t('nav.home'), to: '/' }, { label: t('universities.title') }]} title={t('universities.title')} description={t('universities.description')} />
      <ApiQueryGate queries={[universities]}
        fallback={
          <Container className="py-10">
            <CardGridSkeleton />
          </Container>
        }
      >
        <UniversitiesContent items={universities.data ?? []} />
      </ApiQueryGate>
    </>
  )
}

function UniversitiesContent({ items }: { items: ApiUniversity[] }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [query, setQuery] = useState('')
  const tokens = useMemo(() => tokenize(query), [query])
  const universities = items.filter(u => tokens.every(tok => normalize([u.name, u.nameAr, u.nameEn, u.wilaya].filter(Boolean).join(' ')).includes(tok)))
    .sort((a,b) => b._count.exams - a._count.exams || getLocalizedName(a, lang).localeCompare(getLocalizedName(b, lang)))

  return (
    <Container className="py-8 sm:py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {t('universities.count', { count: universities.length })}
        </p>
        <div className="relative sm:w-80">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('universities.search')} aria-label={t('universities.search')} className="h-11 ps-9 text-base sm:h-10 sm:text-sm" />
        </div>
      </div>

      {universities.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={SearchX}
          title={t('universities.empty.title', { query })}
          description={t('universities.empty.body')}
          actions={
            <Button variant="outline" onClick={() => setQuery('')}>
              {t('search.clear')}
            </Button>
          }
        />
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {universities.map(university => {
            const count = university._count.exams
            const body = (
              <>
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                    <Building2 className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-semibold leading-snug">
                      <Highlight text={getLocalizedName(university, lang)} tokens={tokens} />
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin className="size-3.5 shrink-0" aria-hidden />
                      <Highlight text={university.wilaya ?? "—"} tokens={tokens} />
                    </p>
                  </div>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-sm">
                  {count ? (
                    <span className="text-muted-foreground">
                      <span className="font-medium text-foreground">{t('common.papers', { count: count })}</span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">{t('universities.noPapers')}</span>
                  )}
                  {count > 0 && <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:text-foreground ltr:group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />}
                </div>
              </>
            )
            return (
              <li key={university.id}>
                {count ? (
                  <Link to={examsPath({ university: university.slug })} className="group flex h-full flex-col rounded-xl border bg-card p-5 transition-[border-color,box-shadow] hover:border-foreground/15 hover:shadow-sm">
                    {body}
                  </Link>
                ) : (
                  <div className="flex h-full flex-col rounded-xl border border-dashed bg-card p-5 opacity-80">{body}</div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Container>
  )
}
