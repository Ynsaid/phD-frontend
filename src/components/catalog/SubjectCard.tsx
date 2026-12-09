import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import Highlight from '@/components/common/Highlight'
import { useCatalog } from '@/data/CatalogProvider'
import { uniqueYears } from '@/data/selectors'
import type { Subject } from '@/data/types'
import { useLocalize } from '@/hooks/useLocale'
import { formatAcademicYearShort } from '@/lib/format'

interface Props {
  subject: Subject
  showSpecialization?: boolean
  tokens?: string[]
}

export default function SubjectCard({ subject, showSpecialization = false, tokens = [] }: Props) {
  const { t } = useTranslation()
  const L = useLocalize()
  const { index } = useCatalog()
  const spec = index.specById.get(subject.specializationId)
  const exams = index.examsBySubject.get(subject.id) ?? []
  const years = uniqueYears(exams)
  const solutions = exams.filter((e) => e.hasSolution).length

  return (
    <Link
      to={`/specializations/${spec?.slug}/${subject.slug}`}
      className="group flex h-full flex-col rounded-xl border bg-card p-5 transition-[border-color,box-shadow] duration-150 hover:border-foreground/15 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold leading-snug">
            <Highlight text={L(subject.name)} tokens={tokens} />
          </h3>
          {showSpecialization && spec && <p className="mt-1 text-sm text-muted-foreground">{L(spec.name)}</p>}
        </div>
        <Badge variant={exams.length ? 'brand' : 'muted'} className="shrink-0 tabular">
          {t('common.papers', { count: exams.length })}
        </Badge>
      </div>

      {years.length > 0 ? (
        <div className="mt-4">
          <p className="sr-only">{t('subject.availableYears')}</p>
          <ul className="flex flex-wrap gap-1.5">
            {years.slice(0, 4).map((y) => (
              <li key={y} className="rounded-md border bg-muted/50 px-1.5 py-0.5 text-xs text-muted-foreground tabular">
                {formatAcademicYearShort(y)}
              </li>
            ))}
            {years.length > 4 && <li className="rounded-md px-1 py-0.5 text-xs text-muted-foreground">+{years.length - 4}</li>}
          </ul>
          {solutions > 0 && <p className="mt-3 text-xs text-success">{t('subject.withSolutions', { count: solutions })}</p>}
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">{t('subject.noPapersYet')}</p>
      )}

      <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-medium text-brand">
        {exams.length ? t('subject.viewExams') : t('subject.viewSubject')}
        <ArrowRight className="size-4 transition-transform duration-150 ltr:group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
      </span>
    </Link>
  )
}
