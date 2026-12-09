import { GraduationCap } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

export default function Logo({ className, to = '/' }: { className?: string; to?: string }) {
  const { t } = useTranslation()
  return (
    <Link to={to} className={cn('flex shrink-0 items-center gap-2.5 rounded-md', className)} aria-label={t('brand.homeLabel')}>
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
        <GraduationCap className="size-[18px]" aria-hidden />
      </span>
      <span className="text-[15px] font-semibold tracking-tight" dir="ltr">
        PhD<span className="text-muted-foreground">.dz</span>
      </span>
    </Link>
  )
}
