import { useTranslation } from 'react-i18next'
import { Skeleton } from '@/components/ui/skeleton'

export default function PdfLoading() {
  const { t } = useTranslation()
  return (
    <div role="status" aria-live="polite" className="absolute inset-0 flex justify-center overflow-hidden p-4 sm:p-8">
      <span className="sr-only">{t('viewer.loading')}</span>
      <div className="aspect-[1/1.414] w-full max-w-xl rounded-md border bg-background p-6 shadow-sm sm:p-10">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="mt-6 h-5 w-4/5" />
        <Skeleton className="mt-2 h-5 w-3/5" />
        <div className="mt-8 space-y-2.5">
          {Array.from({ length: 10 }, (_, i) => (
            <Skeleton key={i} className="h-2.5" style={{ width: `${70 + ((i * 23) % 30)}%` }} />
          ))}
        </div>
      </div>
    </div>
  )
}
