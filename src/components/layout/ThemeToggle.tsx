import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/providers/ThemeProvider'
import { cn } from '@/lib/utils'

export default function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme()
  const { t } = useTranslation()
  const label = theme === 'dark' ? t('theme.toLight') : t('theme.toDark')
  return (
    <Button variant="ghost" size="icon-sm" onClick={toggleTheme} aria-label={label} title={label} className={cn('text-muted-foreground hover:text-foreground', className)}>
      {theme === 'dark' ? <Sun /> : <Moon />}
    </Button>
  )
}
