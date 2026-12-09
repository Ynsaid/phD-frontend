import { Toaster as Sonner } from 'sonner'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/providers/ThemeProvider'
import type { CSSProperties } from 'react'

export default function Toaster() {
  const { theme } = useTheme()
  const { i18n } = useTranslation()
  const dir = i18n.dir(i18n.language)
  return (
    <Sonner
      theme={theme}
      dir={dir}
      position={dir === 'rtl' ? 'bottom-left' : 'bottom-right'}
      mobileOffset={{ bottom: '84px' }}
      closeButton
      style={
        {
          fontFamily: 'inherit',
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': '10px',
        } as CSSProperties
      }
      toastOptions={{
        classNames: {
          description: '!text-muted-foreground',
          actionButton: '!bg-primary !text-primary-foreground !font-medium',
        },
      }}
    />
  )
}
