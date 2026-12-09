import { useEffect, useRef } from 'react'
import { WifiOff } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'

export default function OfflineBanner() {
  const online = useOnlineStatus()
  const { t } = useTranslation()
  const wasOffline = useRef(false)

  useEffect(() => {
    if (!online) wasOffline.current = true
    else if (wasOffline.current) {
      wasOffline.current = false
      toast.success(t('offline.back'))
    }
  }, [online, t])

  if (online) return null
  return (
    <div role="status" className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-md animate-pop-in items-start gap-3 rounded-lg border bg-popover p-3.5 text-sm shadow-lg">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-warning-soft text-warning">
        <WifiOff className="size-4" aria-hidden />
      </span>
      <div>
        <p className="font-medium">{t('offline.title')}</p>
        <p className="mt-0.5 text-muted-foreground">{t('offline.body')}</p>
      </div>
    </div>
  )
}
