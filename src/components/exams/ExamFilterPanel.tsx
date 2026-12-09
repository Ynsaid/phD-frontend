import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { Specialization, Subject, University } from '@/data/types'
import { useLocalize } from '@/hooks/useLocale'
import { formatAcademicYear } from '@/lib/format'
import { toggleValue, type ExamQuery, type Facets } from '@/lib/exam-query'
import { cn } from '@/lib/utils'

interface Props {
  query: ExamQuery
  update: (patch: Partial<ExamQuery>) => void
  facets: Facets
  universities: University[]
  years: number[]
  specializations: Specialization[]
  subjects: Subject[]
  showTaxonomy: boolean
}

export default function ExamFilterPanel({ query, update, facets, universities, years, specializations, subjects, showTaxonomy }: Props) {
  const { t } = useTranslation()
  const L = useLocalize()
  const id = useId()

  return (
    <div className="space-y-7">
      <FilterGroup title={t('filters.availability')}>
        <ToggleRow id={`${id}-available`} label={t('filters.downloadable')} count={facets.available} checked={query.available} onChange={(v) => update({ available: v })} />
        <ToggleRow id={`${id}-solution`} label={t('filters.withSolution')} count={facets.solution} checked={query.solution} onChange={(v) => update({ solution: v })} />
      </FilterGroup>

      <FilterGroup title={t('filters.year')}>
        <CheckboxList
          name={`${id}-year`}
          initialVisible={5}
          selected={query.year.map(String)}
          onToggle={(v) => update({ year: toggleValue(query.year, Number(v)) })}
          options={years.map((y) => ({ value: String(y), label: formatAcademicYear(y), count: facets.year.get(String(y)) ?? 0 }))}
        />
      </FilterGroup>

      <FilterGroup title={t('filters.university')}>
        <CheckboxList
          name={`${id}-uni`}
          selected={query.uni}
          onToggle={(v) => update({ uni: toggleValue(query.uni, v) })}
          options={universities.map((u) => ({ value: u.id, label: L(u.shortName), title: L(u.name), count: facets.uni.get(u.id) ?? 0 }))}
        />
      </FilterGroup>

      {showTaxonomy && (
        <>
          <FilterGroup title={t('filters.specialization')}>
            <CheckboxList
              name={`${id}-spec`}
              selected={query.spec}
              onToggle={(v) => update({ spec: toggleValue(query.spec, v) })}
              options={specializations.map((s) => ({ value: s.id, label: L(s.name), count: facets.spec.get(s.id) ?? 0 }))}
            />
          </FilterGroup>
          <FilterGroup title={t('filters.subject')}>
            <CheckboxList
              name={`${id}-subject`}
              selected={query.subject}
              onToggle={(v) => update({ subject: toggleValue(query.subject, v) })}
              options={subjects.map((s) => ({ value: s.id, label: L(s.name), count: facets.subject.get(s.id) ?? 0 }))}
            />
          </FilterGroup>
        </>
      )}
    </div>
  )
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="mb-1.5 px-2 text-xs font-semibold text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  )
}

function ToggleRow({ id, label, count, checked, onChange }: { id: string; label: string; count: number; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-3 rounded-md px-2 py-1.5 hover:bg-accent/60">
      <Label htmlFor={id} className="flex-1 cursor-pointer font-normal">
        {label}
        <span className="text-xs text-muted-foreground tabular">{count}</span>
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

interface Option {
  value: string
  label: string
  title?: string
  count: number
}

function CheckboxList({ name, options, selected, onToggle, initialVisible = 6 }: { name: string; options: Option[]; selected: string[]; onToggle: (v: string) => void; initialVisible?: number }) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? options : options.filter((o, i) => i < initialVisible || selected.includes(o.value))
  return (
    <div>
      <ul className="space-y-px">
        {visible.map((option) => {
          const inputId = `${name}-${option.value}`
          const checked = selected.includes(option.value)
          const disabled = !checked && option.count === 0
          return (
            <li key={option.value}>
              <label
                htmlFor={inputId}
                title={option.title}
                className={cn(
                  'flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accent/60',
                  disabled && 'cursor-not-allowed opacity-45 hover:bg-transparent',
                )}
              >
                <Checkbox id={inputId} checked={checked} disabled={disabled} onCheckedChange={() => onToggle(option.value)} />
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                <span className="text-xs text-muted-foreground tabular">{option.count}</span>
              </label>
            </li>
          )
        })}
      </ul>
      {options.length > initialVisible && (
        <button type="button" onClick={() => setExpanded((e) => !e)} aria-expanded={expanded} className="mt-1 rounded-sm px-2 py-1 text-sm font-medium text-brand hover:underline">
          {expanded ? t('filters.showLess') : t('filters.showAll', { count: options.length })}
        </button>
      )}
    </div>
  )
}
