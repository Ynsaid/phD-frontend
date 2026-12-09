import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { useTranslation } from 'react-i18next'
import Container from './Container'

function LoadingRegion({ children, className }: { children: ReactNode; className?: string }) {
  const { t } = useTranslation()
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{t('common.loading')}</span>
      {children}
    </div>
  )
}

export function CardGridSkeleton({ count = 6, className = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' }: { count?: number; className?: string }) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-xl border bg-card p-5">
          <Skeleton className="size-10 rounded-lg" />
          <Skeleton className="mt-4 h-4 w-2/3" />
          <Skeleton className="mt-2.5 h-3 w-full" />
          <Skeleton className="mt-1.5 h-3 w-4/5" />
          <Skeleton className="mt-5 h-3 w-1/3" />
        </div>
      ))}
    </div>
  )
}

export function ExamListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="grid gap-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:p-5">
          <Skeleton className="size-11 shrink-0 rounded-lg" />
          <div className="flex-1">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="mt-2.5 h-3 w-1/2" />
            <div className="mt-3 flex gap-1.5">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-5 w-14" />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function HeaderSkeleton() {
  return (
    <div className="border-b bg-muted/40">
      <Container className="py-7 sm:py-9">
        <Skeleton className="h-3.5 w-48" />
        <Skeleton className="mt-6 h-8 w-72 max-w-full" />
        <Skeleton className="mt-3 h-4 w-[28rem] max-w-full" />
      </Container>
    </div>
  )
}

export function GridPageSkeleton() {
  return (
    <LoadingRegion>
      <HeaderSkeleton />
      <Container className="py-10">
        <CardGridSkeleton />
      </Container>
    </LoadingRegion>
  )
}

export function ExplorerSkeleton({ withHeader = true }: { withHeader?: boolean }) {
  return (
    <LoadingRegion>
      {withHeader && <HeaderSkeleton />}
      <Container className="py-8 lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-10">
        <div className="hidden space-y-3 lg:block">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-5" style={{ width: `${60 + ((i * 17) % 35)}%` }} />
          ))}
        </div>
        <div>
          <Skeleton className="mb-5 h-10 w-full" />
          <ExamListSkeleton />
        </div>
      </Container>
    </LoadingRegion>
  )
}

export function DetailSkeleton() {
  return (
    <LoadingRegion>
      <Container className="py-8">
        <Skeleton className="h-3.5 w-64" />
        <Skeleton className="mt-8 h-8 w-2/3" />
        <Skeleton className="mt-3 h-4 w-1/3" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Skeleton className="h-[60vh] rounded-xl" />
          <div className="space-y-3">
            <Skeleton className="h-11" />
            <Skeleton className="h-11" />
            <Skeleton className="h-48 rounded-xl" />
          </div>
        </div>
      </Container>
    </LoadingRegion>
  )
}

export function HomeSectionsSkeleton() {
  return (
    <LoadingRegion>
      <Container className="py-12">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="mt-14 h-6 w-56" />
        <CardGridSkeleton className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" />
      </Container>
    </LoadingRegion>
  )
}
