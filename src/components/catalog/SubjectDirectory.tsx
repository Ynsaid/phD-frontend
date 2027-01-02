import { ChevronDown, ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { ApiSubject } from '@/api/types'
import { useLang } from '@/hooks/useLocale'
import { subjectGroups } from '@/lib/subject-groups'
import { getLocalizedName } from '@/lib/localization'
import { subjectPath } from '@/lib/catalog-routes'
import { Badge } from '@/components/ui/badge'
import Highlight from '@/components/common/Highlight'
import { ApiSubjectCard } from './ApiCatalogCards'

export default function SubjectDirectory({ subjects, field, specialization, tokens = [] }: {
  subjects: ApiSubject[]; field: string; specialization: string; tokens?: string[]
}) {
  const lang = useLang()
  const { t } = useTranslation()
  const groups = subjectGroups(subjects, lang)
  return (
    <div className="mt-5 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
      {groups.map(({ key, title, items }) => {
        if (items.length === 1) {
          return <ApiSubjectCard key={key} subject={items[0]} field={field}
            specialization={specialization} tokens={tokens} />
        }
        return (
          <details key={key + ':' + tokens.join(' ')} open={tokens.length > 0}
            className="group rounded-xl border bg-card open:border-brand/30">
            <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl p-5 hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
              <span className="flex-1 font-semibold">{title}</span>
              <Badge variant="muted">{t('common.subjects', { count: items.length })}</Badge>
              <ChevronDown aria-hidden className="size-4 text-muted-foreground motion-safe:transition-transform group-open:rotate-180" />
            </summary>
            <ul className="divide-y border-t">
              {items.map(subject => (
                <li key={subject.id}>
                  <Link to={subjectPath(field, specialization, subject.slug)}
                    className="flex min-h-12 items-center gap-2 px-4 py-3 text-sm hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring">
                    <bdi className="min-w-0 flex-1 font-medium">
                      <Highlight text={getLocalizedName(subject, lang)} tokens={tokens} />
                    </bdi>
                    <Badge variant={subject._count.exams ? 'brand' : 'muted'}>
                      {t('common.papers', { count: subject._count.exams })}
                    </Badge>
                    <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )
      })}
    </div>
  )
}
