import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import SpecIcon from '@/components/common/SpecIcon'
import { useCatalog } from '@/data/CatalogProvider'
import type { Specialization } from '@/data/types'
import { useLocalize } from '@/hooks/useLocale'

export default function SpecializationCard({ spec }: { spec: Specialization }) {
  const { t } = useTranslation()
  const L = useLocalize()
  const { index } = useCatalog()
  const subjects = index.subjectsBySpec.get(spec.id)?.length ?? 0
  const papers = index.examsBySpec.get(spec.id)?.length ?? 0
  return (
    <Link
      to={`/specializations/${spec.slug}`}
      className="group flex h-full flex-col rounded-xl border bg-card p-5 transition-[border-color,box-shadow,transform] duration-150 hover:border-foreground/15 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-4">
        <SpecIcon icon={spec.icon} />
        <ArrowRight className="size-4 text-muted-foreground transition-transform duration-150 group-hover:text-foreground ltr:group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
      </div>
      <h3 className="mt-4 font-semibold leading-snug">{L(spec.name)}</h3>
      <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{L(spec.description)}</p>
      <p className="mt-auto flex items-center gap-2 pt-5 text-[13px] text-muted-foreground">
        <span>{t('common.subjects', { count: subjects })}</span>
        <span aria-hidden className="size-1 rounded-full bg-border" />
        <span className="font-medium text-foreground">{t('common.papers', { count: papers })}</span>
      </p>
    </Link>
  )
}
