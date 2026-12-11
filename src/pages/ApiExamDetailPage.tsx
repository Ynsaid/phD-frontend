import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'

import {
  BookOpen,
  Building2,
  CalendarDays,
  FileQuestion,
  CircleCheck,
} from 'lucide-react'

import { useExam } from '@/hooks/queries/useExams'
import { useLang } from '@/hooks/useLocale'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

import { getLocalizedName } from '@/lib/localization'
import { subjectPath } from '@/lib/catalog-routes'

import Container from '@/components/common/Container'
import PageHeader from '@/components/common/PageHeader'
import ApiQueryGate from '@/components/common/ApiQueryGate'
import EmptyState from '@/components/common/EmptyState'

import {
  ExplorerSkeleton,
} from '@/components/common/Skeletons'

import ApiFileActions from '@/components/exams/ApiFileActions'
import ApiReportDialog from '@/components/exams/ApiReportDialog'

import { NotFoundContent } from './NotFoundPage'

// ==========================================
// UUID VALIDATION
// ==========================================

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// ==========================================
// PAGE
// ==========================================

export default function ApiExamDetailPage() {
  const { examId = '' } = useParams()

  const { t } = useTranslation()

  const lang = useLang()

  const validId = UUID_PATTERN.test(examId)

  const query = useExam(
    validId ? examId : '',
  )

  const exam = query.data

  useDocumentTitle(
    exam?.title ?? t('exam.details'),
  )

  const error = query.error as {
    status?: number
    statusCode?: number
  } | null

  // ==========================================
  // NOT FOUND
  // ==========================================

  if (
    !validId ||
    error?.status === 404 ||
    error?.statusCode === 404
  ) {
    return (
      <NotFoundContent
        title={t('notFound.exam')}
      />
    )
  }

  return (
    <ApiQueryGate
      queries={[query]}
      fallback={<ExplorerSkeleton />}
    >
      {!exam ? (
        <NotFoundContent
          title={t('notFound.exam')}
        />
      ) : (
        <>
          {/* Page header */}

          <PageHeader
            breadcrumbs={[
              {
                label: t('nav.home'),
                to: '/',
              },
              {
                label: t('nav.browse'),
                to: '/exams',
              },
              {
                label: exam.title,
              },
            ]}
            title={exam.title}
            description={
              exam.description ?? ''
            }
          />

          <Container className="space-y-10 py-8">

            {/* Exam metadata */}

            <dl className="grid gap-5 rounded-xl border bg-card p-5 sm:grid-cols-2 lg:grid-cols-4">

              <div className="space-y-2">

                <dt className="flex items-center gap-2 text-sm text-muted-foreground">

                  <BookOpen className="size-4" />

                  {t('detail.fields.subject')}

                </dt>

                <dd className="font-medium">
                  {getLocalizedName(
                    exam.subject,
                    lang,
                  )}
                </dd>

              </div>

              <div className="space-y-2">

                <dt className="flex items-center gap-2 text-sm text-muted-foreground">

                  <Building2 className="size-4" />

                  {t('detail.fields.university')}

                </dt>

                <dd className="font-medium">
                  {getLocalizedName(
                    exam.university,
                    lang,
                  )}
                </dd>

              </div>

              <div className="space-y-2">

                <dt className="flex items-center gap-2 text-sm text-muted-foreground">

                  <CalendarDays className="size-4" />

                  {t('apiPages.year')}

                </dt>

                <dd className="font-medium">
                  {exam.academicYear}
                </dd>

              </div>

              <div className="space-y-2">

                <dt className="flex items-center gap-2 text-sm text-muted-foreground">

                  <CircleCheck className="size-4" />

                  {t('exam.solutionAvailable')}

                </dt>

                <dd
                  className={
                    exam.hasSolution
                      ? 'font-medium text-green-600 dark:text-green-400'
                      : 'font-medium text-muted-foreground'
                  }
                >
                  {t(
                    exam.hasSolution
                      ? 'common.yes'
                      : 'common.no',
                  )}
                </dd>

              </div>

            </dl>

            {/* Exam files */}

            <section aria-labelledby="exam-files">

              <h2
                id="exam-files"
                className="text-xl font-semibold"
              >
                {t('exam.details')}
              </h2>

              <div className="mt-5 space-y-4">

                {exam.files.length > 0 ? (

                  [...exam.files]
                    .sort((a, b) => {
                      return (
                        Number(a.kind === 'SOLUTION') -
                        Number(b.kind === 'SOLUTION')
                      )
                    })
                    .map((file) => (
                      <ApiFileActions
                        key={file.id}
                        file={file}
                      />
                    ))

                ) : (

                  <EmptyState
                    icon={FileQuestion}
                    title={t('exam.fileUnavailable')}
                    description={t('download.unavailable.body')}
                  />

                )}

              </div>


              {/* Report an issue */}

              <div className="mt-5 flex justify-end">
                <ApiReportDialog
                  key={exam.id}
                  examId={exam.id}
                />
              </div>

            </section>

            {/* Specializations */}

            {exam.specializations.length > 0 && (

              <section>

                <h2 className="text-lg font-semibold">
                  {t('nav.specializations')}
                </h2>

                <nav className="mt-4 flex flex-wrap gap-3">

                  {exam.specializations.map(
                    (spec) => (

                      <Link
                        key={spec.id}
                        to={subjectPath(
                          spec.field.slug,
                          spec.slug,
                          exam.subject.slug,
                        )}
                        className="rounded-lg border bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
                      >
                        {getLocalizedName(
                          spec,
                          lang,
                        )}
                      </Link>

                    ),
                  )}

                </nav>

              </section>

            )}

          </Container>

        </>
      )}
    </ApiQueryGate>
  )
}