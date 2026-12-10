import { useState } from 'react'

import {
  Menu,
  Moon,
  Search,
  Sun,
} from 'lucide-react'

import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'

import {
  useSearchDialog,
} from '@/components/search/SearchDialogProvider'

import Logo from '@/components/common/Logo'

import { LANGUAGES } from '@/i18n'

import { useLang } from '@/hooks/useLocale'

import { useTheme } from '@/providers/ThemeProvider'

import { cn } from '@/lib/utils'

import { NAV_ITEMS } from './nav-items'

export default function MobileNav() {
  const [open, setOpen] = useState(false)

  const { t, i18n } = useTranslation()

  const lang = useLang()

  const { theme, setTheme } = useTheme()

  const { openSearch } = useSearchDialog()

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
    >

      <SheetTrigger asChild>

        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label={t('nav.openMenu')}
        >
          <Menu className="size-5" />
        </Button>

      </SheetTrigger>

      <SheetContent
        side="end"
        className="w-[88%]"
      >

        <div className="flex h-16 items-center border-b px-5">

          <Logo />

        </div>

        <SheetTitle className="sr-only">

          {t('nav.menu')}

        </SheetTitle>

        <SheetDescription className="sr-only">

          {t('nav.menuDescription')}

        </SheetDescription>

        <div className="flex-1 overflow-y-auto px-3 py-4">

          {/* Search */}

          <button
            type="button"
            onClick={() => {
              setOpen(false)

              openSearch()
            }}
            className="mb-4 flex h-12 w-full items-center gap-3 rounded-lg border bg-muted/50 px-3.5 text-start text-[15px] text-muted-foreground"
          >

            <Search className="size-[18px]" />

            {t('search.trigger')}

          </button>

          {/* Navigation */}

          <nav aria-label={t('a11y.mainNav')}>

            <ul className="grid gap-0.5">

              {NAV_ITEMS.map((item) => (

                <li key={item.to}>

                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex h-12 items-center rounded-lg px-3.5 text-[15px] font-medium transition-colors',

                        isActive
                          ? 'bg-accent text-foreground'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                      )
                    }
                  >
                    {t(item.labelKey)}
                  </NavLink>

                </li>

              ))}

            </ul>

          </nav>

        </div>

        <div className="space-y-4 border-t p-5 pb-safe">

          {/* Language */}

          <div>

            <p className="mb-2 text-xs font-medium text-muted-foreground">

              {t('language.label')}

            </p>

            <div
              className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1"
              role="radiogroup"
              aria-label={t('language.label')}
            >

              {LANGUAGES.map((language) => (

                <button
                  key={language.code}
                  type="button"
                  role="radio"
                  aria-checked={lang === language.code}
                  lang={language.code}
                  onClick={() =>
                    void i18n.changeLanguage(
                      language.code,
                    )
                  }
                  className={cn(
                    'h-10 rounded-md text-sm font-medium transition-colors',

                    lang === language.code
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {language.label}
                </button>

              ))}

            </div>

          </div>

          {/* Theme */}

          <div>

            <p className="mb-2 text-xs font-medium text-muted-foreground">

              {t('theme.label')}

            </p>

            <div
              className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
              role="radiogroup"
              aria-label={t('theme.label')}
            >

              {(['light', 'dark'] as const).map((mode) => (

                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={theme === mode}
                  onClick={() => setTheme(mode)}
                  className={cn(
                    'flex h-10 items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors',

                    theme === mode
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >

                  {mode === 'light' ? (

                    <Sun className="size-4" />

                  ) : (

                    <Moon className="size-4" />

                  )}

                  {t(`theme.${mode}`)}

                </button>

              ))}

            </div>

          </div>

        </div>

      </SheetContent>

    </Sheet>
  )
}