import { Search } from 'lucide-react'
import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

import Container from '@/components/common/Container'
import Logo from '@/components/common/Logo'

import {
  useSearchDialog,
} from '@/components/search/SearchDialogProvider'

import { cn } from '@/lib/utils'

import LanguageSelect from './LanguageSelect'
import MobileNav from './MobileNav'
import ThemeToggle from './ThemeToggle'

import { NAV_ITEMS } from './nav-items'

const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad/.test(
    navigator.platform || navigator.userAgent,
  )

export default function SiteHeader() {
  const { t } = useTranslation()

  const { openSearch } = useSearchDialog()

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">

      <Container className="flex h-16 items-center gap-2">

        <Logo />

        {/* Desktop navigation */}

        <nav
          aria-label={t('a11y.mainNav')}
          className="ms-6 hidden lg:block"
        >
          <ul className="flex items-center gap-0.5">

            {NAV_ITEMS.map((item) => (

              <li key={item.to}>

                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex h-9 items-center rounded-md px-3 text-sm font-medium transition-colors',

                      isActive
                        ? 'bg-accent text-foreground'
                        : 'text-muted-foreground hover:bg-accent/70 hover:text-foreground',
                    )
                  }
                >
                  {t(item.labelKey)}
                </NavLink>

              </li>

            ))}

          </ul>

        </nav>

        {/* Controls */}

        <div className="ms-auto flex items-center gap-1">

          {/* Desktop search */}

          <button
            type="button"
            onClick={() => openSearch()}
            aria-keyshortcuts="Control+K Meta+K"
            className="me-1 hidden h-9 w-56 items-center gap-2 rounded-md border bg-muted/50 ps-3 pe-1.5 text-sm text-muted-foreground transition-colors hover:border-foreground/15 hover:bg-accent hover:text-foreground md:flex xl:w-72"
          >

            <Search className="size-4 shrink-0" />

            <span className="flex-1 truncate text-start">

              {t('search.trigger')}

            </span>

            <kbd
              dir="ltr"
              className="rounded border bg-background px-1.5 py-0.5 font-sans text-[11px] font-medium text-muted-foreground"
            >
              {isMac ? '⌘ K' : 'Ctrl K'}
            </kbd>

          </button>

          {/* Mobile search */}

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => openSearch()}
            aria-label={t('search.open')}
          >
            <Search className="size-5" />
          </Button>

          <LanguageSelect className="hidden sm:inline-flex" />

          <ThemeToggle className="hidden sm:inline-flex" />

          <MobileNav />

        </div>

      </Container>

    </header>
  )
}