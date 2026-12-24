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
      <PageHeader
        breadcrumbs={[
          { label: t('nav.home'), to: '/' },
          { label: t('universities.title') },
        ]}
        title={t('universities.title')}
        description={t('universities.description')}
      />

      <ApiQueryGate
        queries={[universities]}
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

  const universities = useMemo(
    () =>
      items
        .filter(u =>
          tokens.every(tok =>
            normalize(
              [u.name, u.nameAr, u.nameEn, u.wilaya]
                .filter(Boolean)
                .join(' ')
            ).includes(tok)
          )
        )
        .sort(
          (a, b) =>
            b._count.exams - a._count.exams ||
            getLocalizedName(a, lang).localeCompare(
              getLocalizedName(b, lang)
            )
        ),
    [items, tokens, lang]
  )

  return (
    <Container className="py-8 sm:py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p
          className="text-sm text-muted-foreground"
          aria-live="polite"
        >
          {t('universities.count', {
            count: universities.length,
          })}
        </p>

        <div className="relative sm:w-80">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />

          <Input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t('universities.search')}
            aria-label={t('universities.search')}
            className="h-11 ps-9 text-base sm:h-10 sm:text-sm"
          />
        </div>
      </div>

      {universities.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={SearchX}
          title={t('universities.empty.title', { query })}
          description={t('universities.empty.body')}
          actions={
            <Button
              variant="outline"
              onClick={() => setQuery('')}
            >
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

                  {/* University icon */}
                  <span
                    className="
                      flex size-10 shrink-0 items-center justify-center
                      rounded-lg border bg-muted text-muted-foreground
                      motion-safe:transition
                      duration-300 ease-out
                      group-hover:border-primary/20
                      group-hover:bg-primary/10
                      group-hover:text-primary
                      motion-safe:group-hover:scale-110
                    "
                  >
                    <Building2
                      className="size-5"
                      aria-hidden
                    />
                  </span>

                  {/* University information */}
                  <div className="min-w-0">
                    <h2
                      className="
                        font-semibold leading-snug
                        motion-safe:transition-colors
                        duration-300
                        group-hover:text-primary
                      "
                    >
                      <Highlight
                        text={getLocalizedName(university, lang)}
                        tokens={tokens}
                      />
                    </h2>

                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin
                        className="size-3.5 shrink-0"
                        aria-hidden
                      />

                      <Highlight
                        text={university.wilaya ?? '—'}
                        tokens={tokens}
                      />
                    </p>
                  </div>
                </div>

                {/* Card footer */}
                <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-sm">
                  {count > 0 ? (
                    <span className="text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {t('common.papers', { count })}
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      {t('universities.noPapers')}
                    </span>
                  )}

                  {/* Navigation arrow */}
                  {count > 0 && (
                    <ArrowRight
                      className="
                        size-4 shrink-0 text-muted-foreground
                        motion-safe:transition
                        duration-300 ease-out
                        group-hover:text-primary
                        rtl:rotate-180
                        motion-safe:ltr:group-hover:translate-x-1.5
                        motion-safe:rtl:group-hover:-translate-x-1.5
                      "
                      aria-hidden
                    />
                  )}
                </div>
              </>
            )

            return (
              <li key={university.id}>
                {count > 0 ? (
                  <Link
                    to={examsPath({
                      university: university.slug,
                    })}
                    className="
                      group flex h-full flex-col
                      rounded-xl border bg-card p-5
                      motion-safe:transition
                      duration-300 ease-out
                      hover:border-primary/40
                      hover:shadow-md
                      motion-safe:hover:-translate-y-1
                      motion-safe:active:scale-[0.98]
                      focus-visible:outline-2
                      focus-visible:outline-offset-2
                      focus-visible:outline-primary
                    "
                  >
                    {body}
                  </Link>
                ) : (
                  <div className="flex h-full flex-col rounded-xl border border-dashed bg-card p-5 opacity-80">
                    {body}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Container>
  )
}