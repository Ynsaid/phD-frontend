import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'

import {
  Link,
  useLocation,
  useNavigate,
} from 'react-router'

import { useTranslation } from 'react-i18next'

import {
  Search,
  FileText,
  Layers,
  BookOpen,
  Building2,
  ArrowRight,
  LoaderCircle,
  SearchX,
  RefreshCw,
} from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

import {
  useFields,
  useSpecializations,
  useSubjects,
  useUniversities,
} from '@/hooks/queries/useCatalog'

import {
  useGlobalSearch,
} from '@/hooks/queries/useGlobalSearch'

import { useLang } from '@/hooks/useLocale'

import {
  getLocalizedName,
} from '@/lib/localization'

import {
  fieldPath,
  specializationPath,
  examsPath,
} from '@/lib/catalog-routes'

import {
  normalize,
  tokenize,
} from '@/lib/text'

// ==========================================
// CONTEXT
// ==========================================

interface SearchDialogContextType {
  isOpen: boolean
  openSearch: (initialQuery?: unknown) => void
  closeSearch: () => void
}

const SearchDialogContext =
  createContext<SearchDialogContextType | undefined>(
    undefined,
  )

// ==========================================
// PROVIDER
// ==========================================

export function SearchDialogProvider({
  children,
}: {
  children: ReactNode
}) {
  const [isOpen, setIsOpen] = useState(false)

  const [initialQuery, setInitialQuery] =
    useState('')

  const location = useLocation()

  const openSearch = (value?: unknown) => {
    setInitialQuery(
      typeof value === 'string' ? value : '',
    )

    setIsOpen(true)
  }

  const closeSearch = () => {
    setIsOpen(false)
  }

  // Close when navigating

  useEffect(() => {
    setIsOpen(false)
  }, [location.key])

  // Keyboard shortcut

  useEffect(() => {
    const handleKeyDown = (
      event: KeyboardEvent,
    ) => {
      if (event.repeat) return

      const shortcut =
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'k'

      if (shortcut) {
        event.preventDefault()

        setInitialQuery('')

        setIsOpen((current) => !current)
      }
    }

    window.addEventListener(
      'keydown',
      handleKeyDown,
    )

    return () => {
      window.removeEventListener(
        'keydown',
        handleKeyDown,
      )
    }
  }, [])

  return (
    <SearchDialogContext.Provider
      value={{
        isOpen,
        openSearch,
        closeSearch,
      }}
    >
      {children}

      <Dialog
        open={isOpen}
        onOpenChange={setIsOpen}
      >
        {isOpen && (
          <GlobalSearchDialog
            initialQuery={initialQuery}
            onClose={closeSearch}
          />
        )}
      </Dialog>
    </SearchDialogContext.Provider>
  )
}

// ==========================================
// CUSTOM HOOK
// ==========================================

export function useSearchDialog() {
  const context = useContext(
    SearchDialogContext,
  )

  if (!context) {
    throw new Error(
      'useSearchDialog must be used within SearchDialogProvider',
    )
  }

  return context
}

// ==========================================
// SEARCH RESULT TYPES
// ==========================================

interface SearchResult {
  id: string
  label: string
  description?: string
  to: string
}

// ==========================================
// SEARCH GROUP
// ==========================================

function SearchGroup({
  title,
  results,
  icon: Icon,
  onClose,
}: {
  title: string
  results: SearchResult[]
  icon: typeof Search
  onClose: () => void
}) {
  if (!results.length) {
    return null
  }

  return (
    <section className="space-y-1">

      <h3 className="px-3 py-2 text-xs font-semibold text-muted-foreground">

        {title}

      </h3>

      {results.map((result) => (
        <Link
          key={result.id}
          to={result.to}
          onClick={onClose}
          className="group flex min-h-12 items-center gap-3 rounded-lg px-3 py-2 outline-none transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">

            <Icon className="size-4" />

          </span>

          <span className="min-w-0 flex-1">

            <span className="block truncate text-sm font-medium">

              {result.label}

            </span>

            {result.description && (

              <span className="mt-0.5 block truncate text-xs text-muted-foreground">

                {result.description}

              </span>

            )}

          </span>

          <ArrowRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />

        </Link>
      ))}

    </section>
  )
}

// ==========================================
// SEARCH DIALOG
// ==========================================

function GlobalSearchDialog({
  initialQuery,
  onClose,
}: {
  initialQuery: string
  onClose: () => void
}) {
  const { t } = useTranslation()

  const lang = useLang()

  const navigate = useNavigate()

  const [query, setQuery] =
    useState(initialQuery)

  const search = useGlobalSearch(query)

  const fields = useFields()

  const specializations =
    useSpecializations()

  const subjects = useSubjects()

  const universities = useUniversities()

  const normalizedQuery =
    search.normalizedQuery

  const hasQuery =
    normalizedQuery.length >= 2

  const tokens = tokenize(
    normalizedQuery,
  )

  // ==========================================
  // MATCH CATALOG RECORDS
  // ==========================================

  const matches = (entity: {
    name: string
    nameAr: string | null
    nameEn: string | null
    slug: string
  }) => {
    if (!hasQuery || !tokens.length) {
      return false
    }

    const text = normalize(
      [
        entity.name,
        entity.nameAr,
        entity.nameEn,
        entity.slug,
      ]
        .filter(Boolean)
        .join(' '),
    )

    return tokens.every((token) =>
      text.includes(token),
    )
  }

  // ==========================================
  // EXAM RESULTS
  // ==========================================

  const examResults: SearchResult[] =
    search.results.map((exam) => ({
      id: exam.id,

      label: exam.title,

      description: [
        getLocalizedName(exam.subject, lang),
        getLocalizedName(exam.university, lang),
        exam.academicYear,
      ].join(' · '),

      to: `/exams/${encodeURIComponent(exam.id)}`,
    }))

  // ==========================================
  // FIELD RESULTS
  // ==========================================

  const fieldResults: SearchResult[] =
    (fields.data ?? [])
      .filter(matches)
      .slice(0, 3)
      .map((field) => ({
        id: field.id,

        label: getLocalizedName(field, lang),

        to: fieldPath(field.slug),
      }))

  // ==========================================
  // SPECIALIZATION RESULTS
  // ==========================================

  const specResults: SearchResult[] =
    (specializations.data ?? [])
      .filter(matches)
      .slice(0, 4)
      .map((spec) => ({
        id: spec.id,

        label: getLocalizedName(spec, lang),

        to: specializationPath(
          spec.field.slug,
          spec.slug,
        ),
      }))

  // ==========================================
  // SUBJECT RESULTS
  // ==========================================

  const subjectResults: SearchResult[] =
    (subjects.data ?? [])
      .filter(matches)
      .slice(0, 4)
      .map((subject) => ({
        id: subject.id,

        label: getLocalizedName(subject, lang),

        description: t('common.papers', {
          count: subject._count.exams,
        }),

        to: examsPath({
          subject: subject.slug,
        }),
      }))

  // ==========================================
  // UNIVERSITY RESULTS
  // ==========================================

  const universityResults: SearchResult[] =
    (universities.data ?? [])
      .filter(matches)
      .slice(0, 4)
      .map((university) => ({
        id: university.id,

        label: getLocalizedName(
          university,
          lang,
        ),

        description:
          university.wilaya ?? undefined,

        to: examsPath({
          university: university.slug,
        }),
      }))

  // ==========================================
  // SEARCH STATE
  // ==========================================

  const catalogQueries = [
    fields,
    specializations,
    subjects,
    universities,
  ]

  const catalogLoading =
    catalogQueries.some(
      (item) => item.isPending,
    )

  const catalogError =
    catalogQueries.some(
      (item) => item.isError,
    )

  const isLoading =
    search.isLoading || catalogLoading

  const hasError =
    search.isError || catalogError

  const hasResults =
    examResults.length > 0 ||
    fieldResults.length > 0 ||
    specResults.length > 0 ||
    subjectResults.length > 0 ||
    universityResults.length > 0

  // ==========================================
  // SEARCH ALL PAPERS
  // ==========================================

  const handleSubmit = () => {
    if (!hasQuery) return

    onClose()

    navigate(
      examsPath({
        q: normalizedQuery,
      }),
    )
  }

  // ==========================================
  // RETRY
  // ==========================================

  const handleRetry = () => {
    if (search.isError) {
      void search.refetch()
    }

    catalogQueries
      .filter((item) => item.isError)
      .forEach((item) => {
        void item.refetch()
      })
  }

  return (
    <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-xl">

      <DialogTitle className="sr-only">

        {t('search.dialogTitle')}

      </DialogTitle>

      <DialogDescription className="sr-only">

        {t('search.placeholder')}

      </DialogDescription>

      {/* Search input */}

      <form
        onSubmit={(event) => {
          event.preventDefault()

          handleSubmit()
        }}
        className="flex items-center gap-3 border-b px-4 py-5 pe-12"
      >
        <Search className="size-5 shrink-0 text-muted-foreground" />

        <Input
          type="search"
          value={query}
          maxLength={100}
          autoFocus
          onChange={(event) =>
            setQuery(event.target.value)
          }
          placeholder={t('search.placeholder')}
          aria-label={t('search.label')}
          className="h-11 border-0 bg-transparent shadow-none focus-visible:ring-0"
        />

        {hasQuery && isLoading && (

          <LoaderCircle
            className="size-5 shrink-0 animate-spin text-muted-foreground"
            aria-label={t('common.loading')}
          />

        )}

      </form>

      {/* Results */}

      <div
        className="max-h-[60vh] min-h-32 overflow-y-auto overscroll-contain p-2"
        aria-busy={hasQuery && isLoading}
      >

        {!hasQuery && (

          <div className="space-y-2 px-4 py-10 text-center">

            <Search className="mx-auto size-8 text-muted-foreground" />

            <p className="text-sm text-muted-foreground">

              {t('search.placeholder')}

            </p>

          </div>

        )}

        {hasQuery && isLoading && !hasResults && (

          <div className="flex items-center justify-center gap-3 py-12 text-sm text-muted-foreground">

            <LoaderCircle className="size-5 animate-spin" />

            {t('common.loading')}

          </div>

        )}

        {hasQuery && hasError && (

          <div
            role="alert"
            className="m-2 rounded-lg border border-red-500/20 bg-red-500/5 p-4"
          >

            <p className="text-sm">

              {t('errors.load.title')}

            </p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={handleRetry}
            >
              <RefreshCw className="size-4" />

              {t('common.retry')}

            </Button>

          </div>

        )}

        {hasQuery &&
          !isLoading &&
          !hasError &&
          !hasResults && (

          <div
            aria-live="polite"
            className="px-4 py-12 text-center"
          >

            <SearchX className="mx-auto size-8 text-muted-foreground" />

            <p className="mt-3 font-medium">

              {t('explorer.empty.title')}

            </p>

            <p className="mt-1 text-sm text-muted-foreground">

              {t('explorer.empty.body')}

            </p>

          </div>

        )}

        <SearchGroup
          title={t('search.groups.exam')}
          results={examResults}
          icon={FileText}
          onClose={onClose}
        />

        <SearchGroup
          title={t('apiPages.fields')}
          results={fieldResults}
          icon={Layers}
          onClose={onClose}
        />

        <SearchGroup
          title={t('search.groups.specialization')}
          results={specResults}
          icon={Layers}
          onClose={onClose}
        />

        <SearchGroup
          title={t('search.groups.subject')}
          results={subjectResults}
          icon={BookOpen}
          onClose={onClose}
        />

        <SearchGroup
          title={t('search.groups.university')}
          results={universityResults}
          icon={Building2}
          onClose={onClose}
        />

      </div>

      {/* Footer */}

      {hasQuery && (

        <div className="space-y-2 border-t p-3">

          {search.total > 0 && (

            <p
              aria-live="polite"
              className="px-2 text-xs text-muted-foreground"
            >
              {t('common.papers', {
                count: search.total,
              })}
            </p>

          )}

          <Button
            type="button"
            className="w-full"
            onClick={handleSubmit}
          >

            {t('search.seeAll', {
              query: normalizedQuery,
            })}

            <ArrowRight className="size-4 rtl:rotate-180" />

          </Button>

        </div>

      )}

      <div className="flex items-center justify-between border-t bg-muted/30 px-4 py-3 text-xs text-muted-foreground">

        <span>Ctrl + K / ⌘ K</span>

        <span>Esc — {t('common.close')}</span>

      </div>

    </DialogContent>
  )
}