import { useBreadcrumbStructuredData } from '@/hooks/useStructuredData'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

export interface Crumb {
  label: string
  to?: string
}

export default function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  useBreadcrumbStructuredData(items)

  const { t } = useTranslation()
  return (
    <nav aria-label={t('a11y.breadcrumb')} className={className}>
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted-foreground">
        {items.map((item, i) => {
          const last = i === items.length - 1
          return (
            <li key={`${item.label}-${i}`} className="inline-flex min-w-0 items-center gap-1.5">
              {i > 0 && <ChevronRight className="size-3.5 shrink-0 opacity-60 rtl:rotate-180" aria-hidden />}
              {item.to && !last ? (
                <Link to={item.to} className="rounded-sm transition-colors hover:text-foreground">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? 'page' : undefined} className={cn('truncate', last && 'max-w-[16rem] font-medium text-foreground sm:max-w-md')}>
                  {item.label}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
