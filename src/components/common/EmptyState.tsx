import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  icon: LucideIcon
  title: string
  description?: ReactNode
  actions?: ReactNode
  children?: ReactNode
  className?: string
  tone?: 'neutral' | 'warning' | 'danger'
}

export default function EmptyState({ icon: Icon, title, description, actions, children, className, tone = 'neutral' }: Props) {
  return (
    <div className={cn('flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-12 text-center sm:py-14', className)}>
      <span
        className={cn(
          'flex size-12 items-center justify-center rounded-xl',
          tone === 'neutral' && 'bg-muted text-muted-foreground',
          tone === 'warning' && 'bg-warning-soft text-warning',
          tone === 'danger' && 'bg-danger-soft text-danger',
        )}
      >
        <Icon className="size-6" aria-hidden />
      </span>
      <h3 className="mt-4 text-base font-semibold text-balance">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-muted-foreground text-pretty">{description}</p>}
      {actions && <div className="mt-6 flex flex-wrap justify-center gap-2">{actions}</div>}
      {children}
    </div>
  )
}
