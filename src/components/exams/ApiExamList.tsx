import { examDisplay } from '@/lib/exam-display.mjs'
import { FileText } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import type {
  ApiExam,
  ApiPagination,
} from '@/api/types'

import { useLang } from '@/hooks/useLocale'
import { getLocalizedName } from '@/lib/localization'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

// ==========================================
// EXAM LIST
// ==========================================

interface ApiExamListProps {
  exams: ApiExam[]
}

export function ApiExamList({
  exams,
}: ApiExamListProps) {
  const lang = useLang()
  const { t } = useTranslation()

  return (
    <ul className="mt-5 grid gap-3  md:grid-cols-2 xl:grid-cols-3 ">
      {exams.map((exam) => {
        const { title, badge } = examDisplay(exam, lang)
        const subject = getLocalizedName(exam.subject, lang)
        return (
          <li key={exam.id}>
            <Link
              to={`/exams/${encodeURIComponent(exam.id)}`}
              className="flex items-start gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-foreground/20 hover:shadow-sm"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <FileText
                  className="size-5"
                  aria-hidden="true"
                />
              </span>

              <div className="min-w-0 flex-1">
                <h3 className="break-words font-semibold">
                  <bdi>{title}</bdi>
                </h3>

                <p className="mt-1 text-sm text-muted-foreground">
                  {subject !== title && <><bdi>{subject}</bdi>{' · '}</>}

                  {getLocalizedName(exam.university, lang)}

                  {' · '}

                  <bdi>{exam.academicYear}</bdi>
                </p>

                {badge && <Badge variant="muted" className="mt-2 me-2 whitespace-normal">{badge}</Badge>}
                {exam.hasSolution && (
                  <Badge
                    variant="brand"
                    className="mt-2"
                  >
                    {t('exam.solutionAvailable')}
                  </Badge>
                )}
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

// ==========================================
// PAGINATION
// ==========================================

interface ApiPaginationControlsProps {
  pagination: ApiPagination
  onPage: (page: number) => void
}

export function ApiPaginationControls({
  pagination,
  onPage,
}: ApiPaginationControlsProps) {
  const { t } = useTranslation()

  if (pagination.totalPages <= 1) {
    return null
  }

  return (
    <nav
      aria-label={t('apiPages.pagination')}
      className="mt-6 flex flex-wrap items-center justify-center gap-3"
    >
      <Button
        type="button"
        variant="outline"
        disabled={!pagination.hasPreviousPage}
        onClick={() =>
          onPage(pagination.page - 1)
        }
      >
        {t('apiPages.previous')}
      </Button>

      <span
        aria-live="polite"
        className="text-sm text-muted-foreground tabular-nums"
      >
        {pagination.page} / {pagination.totalPages}
      </span>

      <Button
        type="button"
        variant="outline"
        disabled={
          !pagination.hasNextPage ||
          pagination.page >= 1000
        }
        onClick={() =>
          onPage(pagination.page + 1)
        }
      >
        {t('apiPages.next')}
      </Button>
    </nav>
  )
}