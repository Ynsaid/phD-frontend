import { ArrowRight, Layers } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { ApiField, ApiSpecialization, ApiSubject } from '@/api/types'
import { useLang } from '@/hooks/useLocale'
import { getLocalizedName } from '@/lib/localization'
import { fieldPath, specializationPath, subjectPath } from '@/lib/catalog-routes'
import SpecIcon from '@/components/common/SpecIcon'
import Highlight from '@/components/common/Highlight'
import { Badge } from '@/components/ui/badge'

const card = 'group flex h-full flex-col rounded-xl border bg-card p-5 transition-[border-color,box-shadow] hover:border-foreground/15 hover:shadow-sm'
const arrow = 'size-4 text-muted-foreground transition-transform group-hover:text-foreground ltr:group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5'

function specIcon(slug: string) {
  switch (slug) {
    case 'artificial-intelligence': return 'brain'
    case 'cybersecurity': return 'shield'
    case 'software-engineering': return 'code'
    case 'data-science': return 'chart'
    case 'networks-and-distributed-systems': return 'network'
    case 'information-systems': return 'database'
    default: return 'book'
  }
}

export function FieldCard({ field, count }: { field: ApiField; count?: number }) {
  const lang = useLang()
  const { t } = useTranslation()
  return <Link to={fieldPath(field.slug)} className={card}>
    <div className="flex items-center justify-between"><span className="flex size-10 items-center justify-center rounded-lg border border-brand/15 bg-brand-soft text-brand"><Layers className="size-5" /></span><ArrowRight className={arrow} /></div>
    <h3 className="mt-4 font-semibold">{getLocalizedName(field, lang)}</h3>
    {field.description && <p className="mt-1.5 text-sm text-muted-foreground">{field.description}</p>}
    {count !== undefined && <p className="mt-auto pt-5 text-sm text-muted-foreground">{t('common.specializations', { count })}</p>}
  </Link>
}

export function ApiSpecializationCard({ spec }: { spec: ApiSpecialization }) {
  const lang = useLang()
  const { t } = useTranslation()
  return <Link to={specializationPath(spec.field.slug, spec.slug)} className={card}>
    <div className="flex items-start justify-between gap-4"><SpecIcon icon={specIcon(spec.slug)} /><ArrowRight className={arrow} /></div>
    <h3 className="mt-4 font-semibold">{getLocalizedName(spec, lang)}</h3>
    {spec.description && <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{spec.description}</p>}
    <p className="mt-auto pt-5 text-sm text-muted-foreground">{t('common.subjects', { count: spec._count.subjects })}</p>
  </Link>
}

export function ApiSubjectCard({ subject, field, specialization, tokens = [] }: {
  subject: ApiSubject; field: string; specialization: string; tokens?: string[]
}) {
  const lang = useLang()
  const { t } = useTranslation()
  return <Link to={subjectPath(field, specialization, subject.slug)} className={card}>
    <div className="flex items-start justify-between gap-3">
      <h3 className="min-w-0 font-semibold"><Highlight text={getLocalizedName(subject, lang)} tokens={tokens} /></h3>
      <Badge variant={subject._count.exams ? 'brand' : 'muted'} className="shrink-0 tabular">{t('common.papers', { count: subject._count.exams })}</Badge>
    </div>
    {subject.description && <p className="mt-3 text-sm text-muted-foreground">{subject.description}</p>}
    <span className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-medium text-brand">{t(subject._count.exams ? 'subject.viewExams' : 'subject.viewSubject')}<ArrowRight className={arrow} /></span>
  </Link>
}
