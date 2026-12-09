import type { ReactNode } from 'react'
import Breadcrumbs, { type Crumb } from './Breadcrumbs'
import Container from './Container'

interface Props {
  breadcrumbs?: Crumb[]
  title: string
  description?: ReactNode
  icon?: ReactNode
  meta?: ReactNode
  actions?: ReactNode
}

export default function PageHeader({ breadcrumbs, title, description, icon, meta, actions }: Props) {
  return (
    <div className="border-b bg-muted/40">
      <Container className="py-7 sm:py-9">
        {breadcrumbs && <Breadcrumbs items={breadcrumbs} className="mb-5" />}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            {icon}
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold text-balance ltr:tracking-tight sm:text-3xl">{title}</h1>
              {description && <p className="mt-2 max-w-2xl text-muted-foreground text-pretty">{description}</p>}
              {meta && <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">{meta}</div>}
            </div>
          </div>
          {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
        </div>
      </Container>
    </div>
  )
}

export function MetaItem({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 [&_svg]:size-4 [&_svg]:text-muted-foreground">
      {icon}
      <span>{children}</span>
    </span>
  )
}
