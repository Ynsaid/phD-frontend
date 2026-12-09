import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  Clock,
  CornerDownLeft,
  FileText,
  Layers,
  LoaderCircle,
  Search,
  SearchX,
  Trash2,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import Highlight from '@/components/common/Highlight'
import { useCatalog } from '@/data/CatalogProvider'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useStoredState } from '@/hooks/useStoredState'
import { tokenize } from '@/lib/text'
import { cn } from '@/lib/utils'
import { searchEntries, useSearchEntries, type SearchEntry, type SearchKind } from './search-index'

type Option =
  | { type: 'result'; id: string; entry: SearchEntry }
  | { type: 'recent'; id: string; query: string }
  | { type: 'clear'; id: string }
  | { type: 'all'; id: string; query: string }

interface Section {
  key: string
  label: string
  options: Option[]
}

const KIND_ICONS: Record<SearchKind, LucideIcon> = {
  specialization: Layers,
  subject: BookOpen,
  exam: FileText,
  university: Building2,
  year: CalendarDays,
}

interface Props {
  variant: 'hero' | 'dialog'
  autoFocus?: boolean
  /** Called after the user navigates or dismisses (dialog closes). */
  onDone?: () => void
  className?: string
}

export default function SearchBox({ variant, autoFocus, onDone, className }: Props) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { status } = useCatalog()
  const entries = useSearchEntries()
  const [query, setQuery] = useState('')
  const debounced = useDebouncedValue(query, 120)
  const trimmed = debounced.trim()
  const stale = query.trim() !== trimmed
  const [recent, setRecent] = useStoredState<string[]>('search:recent', [])
  const [focused, setFocused] = useState(false)
  const initialActive = variant === 'dialog' ? 0 : -1
  const [active, setActive] = useState(initialActive)
  const inputRef = useRef<HTMLInputElement>(null)
  const baseId = useId()
  const listId = `${baseId}-listbox`

  const groups = useMemo(() => (trimmed ? searchEntries(entries, trimmed) : []), [entries, trimmed])
  const tokens = useMemo(() => tokenize(trimmed), [trimmed])

  const sections = useMemo<Section[]>(() => {
    if (trimmed) {
      const result: Section[] = groups.map((group) => ({
        key: group.kind,
        label: t(`search.groups.${group.kind}`),
        options: group.items.map((entry) => ({ type: 'result' as const, id: `${baseId}-${entry.key}`, entry })),
      }))
      if (result.length) result.push({ key: 'all', label: '', options: [{ type: 'all', id: `${baseId}-all`, query: trimmed }] })
      return result
    }
    const result: Section[] = []
    if (recent.length) {
      result.push({
        key: 'recent',
        label: t('search.recent'),
        options: [
          ...recent.map((q, i) => ({ type: 'recent' as const, id: `${baseId}-recent-${i}`, query: q })),
          { type: 'clear' as const, id: `${baseId}-clear` },
        ],
      })
    }
    const jump = entries.filter((e) => e.kind === 'specialization').slice(0, 6)
    if (jump.length) {
      result.push({
        key: 'jump',
        label: t('search.jumpTo'),
        options: jump.map((entry) => ({ type: 'result' as const, id: `${baseId}-${entry.key}`, entry })),
      })
    }
    return result
  }, [trimmed, groups, recent, entries, baseId, t])

  const options = useMemo(() => sections.flatMap((s) => s.options), [sections])
  const isOpen = variant === 'dialog' || focused
  const activeOption = isOpen && active >= 0 ? options[active] : undefined
  const resultCount = options.filter((o) => o.type === 'result').length

  useEffect(() => setActive(initialActive), [trimmed, initialActive])

  useEffect(() => {
    if (activeOption) document.getElementById(activeOption.id)?.scrollIntoView({ block: 'nearest' })
  }, [activeOption])

  function remember(value: string) {
    const v = value.trim()
    if (!v) return
    setRecent((prev) => [v, ...prev.filter((p) => p.toLowerCase() !== v.toLowerCase())].slice(0, 6))
  }

  function finish(href: string) {
    navigate(href)
    if (variant === 'hero') {
      inputRef.current?.blur()
      setFocused(false)
    }
    onDone?.()
  }

  function searchAll(value: string) {
    remember(value)
    finish(value ? `/exams?q=${encodeURIComponent(value)}` : '/exams')
  }

  function choose(option: Option) {
    switch (option.type) {
      case 'result':
        if (trimmed) remember(trimmed)
        finish(option.entry.href)
        break
      case 'recent':
        setQuery(option.query)
        inputRef.current?.focus()
        break
      case 'clear':
        setRecent([])
        inputRef.current?.focus()
        break
      case 'all':
        searchAll(option.query)
        break
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!options.length) return
      setFocused(true)
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((i) => (i < 0 && step < 0 ? options.length - 1 : (i + step + options.length) % options.length))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const typed = query.trim()
      if (typed && stale) return searchAll(typed)
      if (activeOption) return choose(activeOption)
      searchAll(typed)
    } else if (event.key === 'Escape' && variant === 'hero') {
      if (query) setQuery('')
      else inputRef.current?.blur()
    }
  }

  const showEmpty = !!trimmed && !stale && status === 'ready' && groups.length === 0
  const showList = isOpen && (status === 'loading' || sections.length > 0 || showEmpty)

  const panel = (
    <>
      {status === 'loading' && (
        <div className="flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground" role="status">
          <LoaderCircle className="size-4 animate-spin" />
          {t('search.loading')}
        </div>
      )}
      {showEmpty && (
        <div className="px-5 py-10 text-center">
          <SearchX className="mx-auto size-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 font-medium">{t('search.empty.title', { query: trimmed })}</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{t('search.empty.body')}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button variant="outline" size="sm" onMouseDown={(e) => e.preventDefault()} onClick={() => finish('/exams')}>
              {t('search.empty.browse')}
            </Button>
            <Button variant="outline" size="sm" onMouseDown={(e) => e.preventDefault()} onClick={() => finish('/specializations')}>
              {t('search.empty.specializations')}
            </Button>
          </div>
        </div>
      )}
      {sections.length > 0 && (
        <div
          id={listId}
          role="listbox"
          aria-label={t('search.results')}
          className={cn('overflow-y-auto overscroll-contain p-2', variant === 'hero' ? 'max-h-[min(60vh,420px)]' : 'flex-1 sm:max-h-[min(60vh,460px)] sm:flex-none')}
          onMouseDown={(e) => e.preventDefault()}
        >
          {sections.map((section) => (
            <div key={section.key} role="group" aria-labelledby={section.label ? `${baseId}-g-${section.key}` : undefined} className="py-1 first:pt-0">
              {section.label && (
                <div id={`${baseId}-g-${section.key}`} className="px-2.5 pb-1.5 pt-2 text-xs font-medium text-muted-foreground">
                  {section.label}
                </div>
              )}
              {section.options.map((option) => {
                const index = options.indexOf(option)
                return (
                  <OptionRow
                    key={option.id}
                    option={option}
                    active={index === active}
                    tokens={tokens}
                    onHover={() => setActive(index)}
                    onSelect={() => choose(option)}
                  />
                )
              })}
            </div>
          ))}
        </div>
      )}
    </>
  )

  return (
    <div className={cn(variant === 'hero' ? 'relative' : 'flex min-h-0 flex-1 flex-col', className)}>
      <div
        className={cn(
          'flex items-center',
          variant === 'hero'
            ? 'h-14 rounded-xl border bg-background shadow-sm transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/15'
            : 'h-14 shrink-0 gap-1 border-b px-2 sm:px-3',
        )}
      >
        <Search className={cn('shrink-0 text-muted-foreground', variant === 'hero' ? 'ms-4 size-5' : 'ms-2 size-5')} aria-hidden />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={activeOption?.id}
          aria-autocomplete="list"
          aria-label={t('search.label')}
          placeholder={t('search.placeholder')}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setFocused(true)
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:outline-none"
        />
        {query && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setQuery('')
              inputRef.current?.focus()
            }}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label={t('search.clear')}
          >
            <X className="size-4" />
          </button>
        )}
        {variant === 'hero' ? (
          <Button className="me-2 ms-1 hidden h-10 sm:inline-flex" onMouseDown={(e) => e.preventDefault()} onClick={() => searchAll(query.trim())}>
            {t('search.submit')}
          </Button>
        ) : (
          <Button variant="ghost" size="sm" className="shrink-0 text-muted-foreground" onClick={onDone}>
            <span className="sm:hidden">{t('common.cancel')}</span>
            <kbd className="hidden rounded border bg-muted px-1.5 py-0.5 font-sans text-[11px] sm:inline">Esc</kbd>
          </Button>
        )}
      </div>

      {showList &&
        (variant === 'hero' ? (
          <div className="absolute inset-x-0 top-full z-30 mt-2 animate-pop-in overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-xl">{panel}</div>
        ) : (
          panel
        ))}

      {variant === 'dialog' && (
        <div className="hidden shrink-0 items-center gap-4 border-t px-4 py-2.5 text-xs text-muted-foreground sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded border bg-muted px-1 font-sans">↑</kbd>
            <kbd className="rounded border bg-muted px-1 font-sans">↓</kbd>
            {t('search.hints.navigate')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded border bg-muted px-1 font-sans">↵</kbd>
            {t('search.hints.open')}
          </span>
          <span className="ms-auto">{t('search.hints.languages')}</span>
        </div>
      )}

      <div aria-live="polite" className="sr-only">
        {trimmed && !stale ? (resultCount ? t('search.resultsCount', { count: resultCount }) : t('search.empty.title', { query: trimmed })) : ''}
      </div>
    </div>
  )
}

function OptionRow({ option, active, tokens, onHover, onSelect }: { option: Option; active: boolean; tokens: string[]; onHover: () => void; onSelect: () => void }) {
  const { t } = useTranslation()
  const base = 'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors'
  const common = { id: option.id, role: 'option' as const, 'aria-selected': active, onMouseMove: onHover, onClick: onSelect }

  if (option.type === 'result') {
    const { entry } = option
    const Icon = KIND_ICONS[entry.kind]
    return (
      <div {...common} className={cn(base, active && 'bg-accent')}>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-background text-muted-foreground">
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-foreground" dir="auto" lang={entry.lang}>
            <Highlight text={entry.label} tokens={tokens} />
          </span>
          {entry.sublabel && (
            <span className="block truncate text-xs text-muted-foreground">
              <Highlight text={entry.sublabel} tokens={tokens} />
            </span>
          )}
        </span>
        {entry.meta && <span className="hidden shrink-0 text-xs text-muted-foreground tabular sm:inline">{entry.meta}</span>}
        <CornerDownLeft className={cn('size-3.5 shrink-0 text-muted-foreground rtl:-scale-x-100', !active && 'invisible')} aria-hidden />
      </div>
    )
  }
  if (option.type === 'recent') {
    return (
      <div {...common} className={cn(base, active && 'bg-accent')}>
        <Clock className="ms-2 size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="flex-1 truncate" dir="auto">
          {option.query}
        </span>
      </div>
    )
  }
  if (option.type === 'clear') {
    return (
      <div {...common} className={cn(base, 'text-muted-foreground', active && 'bg-accent text-foreground')}>
        <Trash2 className="ms-2 size-4 shrink-0" aria-hidden />
        <span className="flex-1">{t('search.clearHistory')}</span>
      </div>
    )
  }
  return (
    <div {...common} className={cn(base, 'mt-1 border-t pt-3 font-medium text-brand', active && 'bg-accent')}>
      <Search className="ms-2 size-4 shrink-0" aria-hidden />
      <span className="flex-1 truncate">{t('search.seeAll', { query: option.query })}</span>
      <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden />
    </div>
  )
}
