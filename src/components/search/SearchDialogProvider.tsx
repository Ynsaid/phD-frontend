import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useTranslation } from 'react-i18next'
import { isTypingTarget } from '@/lib/utils'
import SearchBox from './SearchBox'

const SearchDialogContext = createContext<{ openSearch: () => void }>({ openSearch: () => {} })

export function SearchDialogProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const { t } = useTranslation()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.key === 'k' || event.key === 'K') && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setOpen((o) => !o)
      } else if (event.key === '/' && !isTypingTarget(event.target) && !event.metaKey && !event.ctrlKey) {
        event.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const value = useMemo(() => ({ openSearch: () => setOpen(true) }), [])

  return (
    <SearchDialogContext.Provider value={value}>
      {children}
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in dark:bg-black/60" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-50 flex flex-col bg-popover text-popover-foreground outline-none data-[state=closed]:animate-dialog-out data-[state=open]:animate-dialog-in sm:inset-x-4 sm:bottom-auto sm:top-[10vh] sm:mx-auto sm:max-w-2xl sm:overflow-hidden sm:rounded-xl sm:border sm:shadow-2xl"
          >
            <DialogPrimitive.Title className="sr-only">{t('search.dialogTitle')}</DialogPrimitive.Title>
            <SearchBox variant="dialog" autoFocus onDone={() => setOpen(false)} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </SearchDialogContext.Provider>
  )
}

export function useSearchDialog() {
  return useContext(SearchDialogContext)
}
