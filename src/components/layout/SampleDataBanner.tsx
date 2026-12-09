import { Info, X } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useStoredState } from '@/hooks/useStoredState'

export default function SampleDataBanner() {
  const { t } = useTranslation()
  const [dismissed, setDismissed] = useStoredState('banner:sample-dismissed', false)
  if (dismissed) return null
  return (
    <div role="region" aria-label={t('banner.label')} className="border-b bg-brand-soft/60 text-[13px]">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 sm:px-6 lg:px-8">
        <Info className="size-4 shrink-0 text-brand" aria-hidden />
        <p className="min-w-0 flex-1 text-foreground/85">
          <span className="font-semibold text-foreground">{t('banner.title')}</span> {t('banner.body')}{' '}
          <Link to="/about#data" className="font-medium text-brand underline-offset-2 hover:underline">
            {t('banner.learnMore')}
          </Link>
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="-me-1.5 inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground"
          aria-label={t('banner.dismiss')}
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  )
}
