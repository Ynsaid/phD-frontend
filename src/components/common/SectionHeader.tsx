import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'

export default function SectionHeader({ id, title, description, action }: { id?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <h2 id={id} className="text-xl font-semibold ltr:tracking-tight">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-muted-foreground text-pretty">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function SectionLink({ to, label }: { to: string; label?: string }) {
  const { t } = useTranslation()
  return (
    <Link to={to} className="group inline-flex items-center gap-1 rounded-sm text-sm font-medium text-brand underline-offset-4 hover:underline">
      {label ?? t('common.viewAll')}
      <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
    </Link>
  )
}
