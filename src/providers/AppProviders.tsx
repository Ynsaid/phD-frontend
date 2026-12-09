import type { ReactNode } from 'react'
import { Direction } from 'radix-ui'
import { useTranslation } from 'react-i18next'
import { ThemeProvider } from './ThemeProvider'
import { CatalogProvider } from '@/data/CatalogProvider'
import { AdminAuthProvider } from '@/admin/AdminAuth'
import { TooltipProvider } from '@/components/ui/tooltip'
import Toaster from '@/components/ui/sonner'

export default function AppProviders({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation()
  const dir = i18n.dir(i18n.language)
  return (
    <ThemeProvider>
      <Direction.Provider dir={dir}>
        <TooltipProvider delayDuration={300}>
          <CatalogProvider>
            <AdminAuthProvider>
              {children}
              <Toaster />
            </AdminAuthProvider>
          </CatalogProvider>
        </TooltipProvider>
      </Direction.Provider>
    </ThemeProvider>
  )
}
