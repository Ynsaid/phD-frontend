import { createContext, useContext, useEffect, useState, lazy, Suspense, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { LoaderCircle } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'

const GlobalSearchContent = lazy(() => import('./GlobalSearchContent'))

// ==========================================
// CONTEXT
// ==========================================

interface SearchDialogContextType {
  isOpen: boolean
  openSearch: (initialQuery?: unknown) => void
  closeSearch: () => void
}

const SearchDialogContext =
  createContext<SearchDialogContextType | undefined>(
    undefined,
  )

// ==========================================
// PROVIDER
// ==========================================

export function SearchDialogProvider({
  children,
}: {
  children: ReactNode
}) {
  const [isOpen, setIsOpen] = useState(false)

  const [initialQuery, setInitialQuery] =
    useState('')

  const location = useLocation()
  const { t } = useTranslation()

  const openSearch = (value?: unknown) => {
    setInitialQuery(
      typeof value === 'string' ? value : '',
    )

    setIsOpen(true)
  }

  const closeSearch = () => {
    setIsOpen(false)
  }

  // Close when navigating

  useEffect(() => {
    setIsOpen(false)
  }, [location.key])

  // Keyboard shortcut

  useEffect(() => {
    const handleKeyDown = (
      event: KeyboardEvent,
    ) => {
      if (event.repeat) return

      const shortcut =
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'k'

      if (shortcut) {
        event.preventDefault()

        setInitialQuery('')

        setIsOpen((current) => !current)
      }
    }

    window.addEventListener(
      'keydown',
      handleKeyDown,
    )

    return () => {
      window.removeEventListener(
        'keydown',
        handleKeyDown,
      )
    }
  }, [])

  return (
    <SearchDialogContext.Provider
      value={{
        isOpen,
        openSearch,
        closeSearch,
      }}
    >
      {children}

      <Dialog
        open={isOpen}
        onOpenChange={setIsOpen}
      >
        {isOpen && (
          <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-xl">
            <DialogTitle className="sr-only">{t('search.dialogTitle')}</DialogTitle>
            <DialogDescription className="sr-only">{t('search.placeholder')}</DialogDescription>
            <Suspense fallback={
              <div role="status" className="flex min-h-40 items-center justify-center gap-2 p-6 text-sm text-muted-foreground">
                <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                {t('common.loading')}
              </div>
            }>
              <GlobalSearchContent initialQuery={initialQuery} onClose={closeSearch} />
            </Suspense>
          </DialogContent>
        )}
      </Dialog>
    </SearchDialogContext.Provider>
  )
}

// ==========================================
// CUSTOM HOOK
// ==========================================

export function useSearchDialog() {
  const context = useContext(
    SearchDialogContext,
  )

  if (!context) {
    throw new Error(
      'useSearchDialog must be used within SearchDialogProvider',
    )
  }

  return context
}
