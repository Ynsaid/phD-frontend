import {
  useEffect, useId, useMemo, useRef, useState,
  type FormEvent, type ReactNode,
} from 'react'
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { Dialog } from 'radix-ui'
import { ChevronDown, Layers, LoaderCircle, Plus, RefreshCw, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminAuth } from '@/admin/AdminAuth'
import { catalogError, useCatalogCopy, type CatalogCopy } from '@/admin/catalog-copy'
import {
  adminCatalogApi, catalogKinds,
  type CatalogKind, type CatalogItem, type CatalogInput,
} from '@/api/admin-catalog.api'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang } from '@/hooks/useLocale'
import { getLocalizedName } from '@/lib/localization'

const PAGE_SIZE = 9
const SUBJECT_LIMIT = 100 // Per specialization, not per subject.
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const selectClass = 'h-10 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-50'
type Lang = ReturnType<typeof useLang>
type Editor = { type: 'form'; item?: CatalogItem } | { type: 'links'; item: CatalogItem }

const labels = {
  ar: {
    all: 'كل المجالات', unknown: 'مجال غير محدد', find: 'ابحث باسم المجال أو التخصص أو معرّف الرابط',
    next: 'التالي', previous: 'السابق', selected: 'التخصصات المحددة', full: 'مكتمل (100 مادة)',
    choose: 'ربط المادة بتخصصات', add: 'إضافة روابط جديدة',
    hint: 'اختر تخصصًا أو أكثر، حتى من مجالات مختلفة. يمكنك أيضًا حفظ المادة دون ربطها الآن.',
    editHint: 'حدّد التخصصات التي تريد إضافتها فقط. تبقى الروابط السابقة كما هي. لإزالة رابط، افتح «إدارة المواد» في التخصص.',
    none: 'لا توجد تخصصات بعد. يمكنك إضافة تخصص ثم ربط المادة به.',
    partial: 'حُفظت المادة، لكن تعذّر تأكيد بعض الروابط.', retry: 'إعادة محاولة الروابط غير المؤكدة',
    linking: 'جارٍ ربط المادة', removeChoice: 'إلغاء تحديد', clear: 'مسح التحديد',
    needField: 'أضف مجالًا أكاديميًا أولًا لإنشاء تخصص.',
  },
  fr: {
    all: 'Tous les domaines', unknown: 'Domaine non renseigné', find: 'Rechercher un domaine, une spécialité ou un identifiant',
    next: 'Suivant', previous: 'Précédent', selected: 'Spécialités sélectionnées', full: 'Complet (100 matières)',
    choose: 'Associer la matière à des spécialités', add: 'Ajouter des liens',
    hint: 'Choisissez une ou plusieurs spécialités, même dans différents domaines. Vous pouvez aussi les associer plus tard.',
    editHint: 'Sélectionnez uniquement les liens à ajouter. Les liens actuels sont conservés. Pour en retirer un, utilisez « Gérer les matières » dans la spécialité.',
    none: 'Aucune spécialité disponible. Vous pourrez associer la matière plus tard.',
    partial: 'Matière enregistrée. Certains liens restent à confirmer.', retry: 'Réessayer les liens non confirmés',
    linking: 'Association en cours', removeChoice: 'Désélectionner', clear: 'Effacer la sélection',
    needField: 'Ajoutez un domaine avant de créer une spécialité.',
  },
  en: {
    all: 'All fields', unknown: 'Unassigned field', find: 'Search by field, specialization or slug',
    next: 'Next', previous: 'Previous', selected: 'Selected specializations', full: 'Full (100 subjects)',
    choose: 'Link subject to specializations', add: 'Add new links',
    hint: 'Choose one or more specializations across any fields. You can also link this subject later.',
    editHint: 'Choose only the links to add. Existing links are kept. To remove a link, open Manage subjects in the specialization.',
    none: 'No specializations yet. You can link this subject later.',
    partial: 'Subject saved. Some links could not be confirmed.', retry: 'Retry unconfirmed links',
    linking: 'Linking subject', removeChoice: 'Deselect', clear: 'Clear selection',
    needField: 'Add an academic field before creating a specialization.',
  },
}

function matches(row: CatalogItem, search: string) {
  const q = search.trim().toLocaleLowerCase()
  return !q || [row.name, row.nameAr, row.nameEn, row.slug]
    .some(value => value?.toLocaleLowerCase().includes(q))
}

function sameIds(a: string[], b: string[]) {
  const ids = new Set(b)
  return a.length === b.length && ids.size === b.length && a.every(id => ids.delete(id))
}

function toggle(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter(current => current !== id) : [...ids, id]
}

type SpecGroup = {
  id: string
  title: string
  field?: CatalogItem
  rows: CatalogItem[]
}

function groupSpecs(specs: CatalogItem[], fields: CatalogItem[], lang: Lang) {
  const byId = new Map(fields.map(field => [field.id, field]))
  const groups = new Map<string, SpecGroup>()
  const sort = new Intl.Collator(lang, { numeric: true, sensitivity: 'base' })

  for (const row of specs) {
    const id = row.field?.id ?? '__unassigned__'
    let group = groups.get(id)
    if (!group) {
      const field = byId.get(id)
      const title = field ? getLocalizedName(field, lang) : row.field?.name || labels[lang].unknown
      group = { id, title, field, rows: [] }
      groups.set(id, group)
    }
    group.rows.push(row)
  }

  for (const group of groups.values()) {
    group.rows.sort((a, b) => sort.compare(getLocalizedName(a, lang), getLocalizedName(b, lang)))
  }
  return Array.from(groups.values()).sort((a, b) => sort.compare(a.title, b.title))
}

function filterGroups(groups: SpecGroup[], fieldId: string, search: string) {
  const q = search.trim().toLocaleLowerCase()
  return groups.filter(group => !fieldId || group.id === fieldId).map(group => {
    if (!q || group.title.toLocaleLowerCase().includes(q) || (group.field && matches(group.field, q))) {
      return group
    }
    return { ...group, rows: group.rows.filter(row => matches(row, q)) }
  }).filter(group => group.rows.length > 0)
}

function FieldSection({ group, initiallyOpen, selected, renderItem }: {
  group: SpecGroup
  initiallyOpen: boolean
  selected?: string[]
  renderItem: (row: CatalogItem) => ReactNode
}) {
  const lang = useLang()
  const ui = labels[lang]
  const id = useId()
  const [open, setOpen] = useState(initiallyOpen)
  const [page, setPage] = useState(0)
  const count = group.rows.length
  const pages = Math.ceil(count / PAGE_SIZE)
  const current = Math.min(page, pages - 1)
  const start = current * PAGE_SIZE
  const checked = selected ? group.rows.filter(row => selected.includes(row.id)).length : 0

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(value => !value)}
          className="flex w-full items-center gap-3 bg-muted/50 px-4 py-3 text-start hover:bg-muted focus-visible:outline-offset-[-3px]"
        >
          <Layers aria-hidden="true" className="size-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1 break-words font-semibold">{group.title}</span>
          {checked > 0 && <span className="text-xs text-primary">{ui.selected} ({checked})</span>}
          <span className="rounded-full border bg-background px-2.5 py-0.5 text-xs font-medium tabular-nums">{count}</span>
          <ChevronDown aria-hidden="true" className={open ? 'size-4 rotate-180' : 'size-4'} />
        </button>
      </h3>
      <div id={id} hidden={!open}>
        {open && (
          <ul className="grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-3">
            {group.rows.slice(start, start + PAGE_SIZE).map(row => (
              <li key={row.id} className="min-w-0">{renderItem(row)}</li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-3 border-t px-3 py-2">
            <Button type="button" size="sm" variant="outline" disabled={current === 0}
              onClick={() => setPage(current - 1)}>{ui.previous}</Button>
            <span aria-live="polite" dir="ltr" className="text-xs tabular-nums text-muted-foreground">
              {start + 1}–{Math.min(start + PAGE_SIZE, count)} / {count}
            </span>
            <Button type="button" size="sm" variant="outline" disabled={current + 1 >= pages}
              onClick={() => setPage(current + 1)}>{ui.next}</Button>
          </div>
        )}
      </div>
    </section>
  )
}

// The catalog and the subject form have independent filters and pagination.
function SpecializationBrowser({ specs, fields, selected, renderItem }: {
  specs: CatalogItem[]
  fields: CatalogItem[]
  selected?: string[]
  renderItem: (row: CatalogItem) => ReactNode
}) {
  const lang = useLang()
  const c = useCatalogCopy()
  const ui = labels[lang]
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const groups = useMemo(() => groupSpecs(specs, fields, lang), [specs, fields, lang])
  const fieldId = groups.some(group => group.id === filter) ? filter : ''
  const shown = useMemo(() => filterGroups(groups, fieldId, search), [groups, fieldId, search])
  const total = shown.reduce((sum, group) => sum + group.rows.length, 0)

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input type="search" className="min-w-0 flex-1 basis-60" aria-label={ui.find}
          placeholder={ui.find} value={search} onChange={e => setSearch(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }} />
        <select className={selectClass + ' min-w-0 sm:max-w-64'} aria-label={c.field}
          value={fieldId} onChange={e => setFilter(e.target.value)}>
          <option value="">{ui.all}</option>
          {groups.map(group => (
            <option key={group.id} value={group.id}>{group.title} ({group.rows.length})</option>
          ))}
        </select>
        <span role="status" className="text-xs tabular-nums text-muted-foreground">
          {c.specializations} <bdi dir="ltr">{total} / {specs.length}</bdi>
        </span>
      </div>
      {!shown.length && <p className="rounded-lg border p-5 text-center text-sm">{c.empty}</p>}
      <div className={selected ? 'max-h-80 space-y-3 overflow-y-auto pe-1' : 'space-y-3'}>
        {shown.map((group, index) => (
          <FieldSection key={JSON.stringify([group.id, fieldId, search.trim()])}
            group={group} selected={selected} renderItem={renderItem}
            initiallyOpen={index === 0 || !!search.trim() || !!fieldId} />
        ))}
      </div>
    </div>
  )
}

function SpecPicker({ fields, specs, ids, onChange, editing }: {
  fields: CatalogItem[]
  specs: CatalogItem[]
  ids: string[]
  onChange: (ids: string[]) => void
  editing: boolean
}) {
  const lang = useLang()
  const ui = labels[lang]
  const c = useCatalogCopy()
  const chosen = specs.filter(row => ids.includes(row.id))
  const fieldNames = new Map(fields.map(field => [field.id, getLocalizedName(field, lang)]))

  return (
    <div className="min-w-0 space-y-3 rounded-xl border p-3 sm:p-4">
      <div>
        <h3 className="font-medium">{editing ? ui.add : ui.choose} ({c.optional})</h3>
        <p className="mt-1 text-sm text-muted-foreground">{editing ? ui.editHint : ui.hint}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span aria-live="polite" className="text-sm font-medium">{ui.selected} ({ids.length})</span>
        {ids.length > 0 && <Button type="button" size="sm" variant="ghost" onClick={() => onChange([])}>{ui.clear}</Button>}
      </div>
      {chosen.length > 0 && (
        <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
          {chosen.map(row => {
            const field = row.field && (fieldNames.get(row.field.id) ?? row.field.name)
            const label = [field, getLocalizedName(row, lang)].filter(Boolean).join(' / ')
            return (
              <button key={row.id} type="button" aria-label={ui.removeChoice + ' ' + label}
                onClick={() => onChange(toggle(ids, row.id))}
                className="inline-flex max-w-full items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs text-primary">
                <span className="truncate">{label}</span><X aria-hidden="true" className="size-3.5 shrink-0" />
              </button>
            )
          })}
        </div>
      )}
      {specs.length === 0 ? <p className="text-sm text-muted-foreground">{ui.none}</p> : (
        <SpecializationBrowser specs={specs} fields={fields} selected={ids} renderItem={row => {
          const checked = ids.includes(row.id)
          const full = (row._count?.subjects ?? 0) >= SUBJECT_LIMIT
          return (
            <label className={'flex h-full items-start gap-3 rounded-lg border p-3 text-sm ' +
              (checked ? 'border-primary bg-primary/5' : full ? 'opacity-60' : 'cursor-pointer hover:bg-accent/50')}>
              <input type="checkbox" className="mt-1 size-4 shrink-0 accent-primary" checked={checked}
                disabled={full && !checked} onChange={() => onChange(toggle(ids, row.id))} />
              <span className="min-w-0 break-words">
                <span className="block font-medium">{getLocalizedName(row, lang)}</span>
                <bdi dir="ltr" className="block break-all text-start text-xs text-muted-foreground">{row.slug}</bdi>
                {full && <span className="text-xs">{ui.full}</span>}
              </span>
            </label>
          )
        }} />
      )}
    </div>
  )
}

type FailedLink = { spec: CatalogItem; reason: string }
type LinkReport = { subject: CatalogItem; failed: FailedLink[] }

// PUT replaces all subjects. Read only requested specializations, then merge
// each current list immediately before writing it. Retries never POST a subject.
async function linkSubject(
  subject: CatalogItem,
  targets: CatalogItem[],
  c: CatalogCopy,
  lang: Lang,
  reportProgress: (done: number, total: number) => void,
): Promise<LinkReport> {
  if (!subject?.id) throw new Error(c.changed)
  const unique = Array.from(new Map(targets.map(spec => [spec.id, spec])).values())
  const failed: FailedLink[] = []
  let cursor = 0
  let finished = 0

  async function worker() {
    while (cursor < unique.length) {
      const spec = unique[cursor++]
      if (!spec) return
      try {
        const current = await adminCatalogApi.subjects(spec.id)
        const ids = current.map(row => row.id)
        if (ids.some(id => !id) || new Set(ids).size !== ids.length) throw new Error(c.changed)
        if (ids.includes(subject.id)) continue
        if (ids.length >= SUBJECT_LIMIT) {
          failed.push({ spec, reason: labels[lang].full })
          continue
        }
        const next = [...ids, subject.id]
        const result = await adminCatalogApi.assign(spec.id, next)
        if (result.specializationId !== spec.id || result.totalSubjects !== next.length ||
          (Array.isArray(result.subjectIds) && !sameIds(result.subjectIds, next))) {
          throw new Error(c.changed)
        }
      } catch (err) {
        failed.push({ spec, reason: catalogError(err, c) })
      } finally {
        reportProgress(++finished, unique.length)
      }
    }
  }

  reportProgress(0, unique.length)
  await Promise.all(Array.from({ length: Math.min(3, unique.length) }, () => worker()))
  return { subject, failed }
}

export default function AdminCatalogPage() {
  const c = useCatalogCopy()
  const lang = useLang()
  const ui = labels[lang]
  useDocumentTitle(c.title)
  const { admin, status, pending } = useAdminAuth()
  const allowed = status === 'authenticated' && !!admin && !pending
  const cache = useQueryClient()
  const prefix = ['admin', admin?.id ?? null, 'catalog'] as const
  const [kind, setKind] = useState<CatalogKind>('fields')
  const [search, setSearch] = useState('')
  const [editor, setEditor] = useState<Editor | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [stale, setStale] = useState(false)
  const [partial, setPartial] = useState<LinkReport | null>(null)
  const [progress, setProgress] = useState('')
  const [pendingDelete, setPendingDelete] = useState<CatalogItem | null>(null)
  const lock = useRef(false)
  const editorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (editor) editorRef.current?.focus()
  }, [editor])

  const queries = useQueries({
    queries: catalogKinds.map(k => ({
      queryKey: [...prefix, k],
      queryFn: ({ signal }: { signal: AbortSignal }) => adminCatalogApi.list(k, signal),
      enabled: allowed, staleTime: 0, gcTime: 0, retry: false,
    })),
  })

  const current = queries[catalogKinds.indexOf(kind)]
  const fieldQuery = queries[catalogKinds.indexOf('fields')]
  const specQuery = queries[catalogKinds.indexOf('specializations')]
  const subjectQuery = queries[catalogKinds.indexOf('subjects')]
  const fields = fieldQuery.data ?? []
  const specs = specQuery.data ?? []
  const subjects = subjectQuery.data ?? []
  const disabled = busy || !allowed || stale
  const ready = !current.isPending && !current.isError && !!current.data
  const missingField = kind === 'specializations' && (fieldQuery.isError || !fields.length)
  const rows = (current.data ?? []).filter(row => matches(row, search))

  async function refresh() {
    await Promise.all([
      cache.invalidateQueries({ queryKey: prefix }, { throwOnError: true }),
      cache.invalidateQueries({ queryKey: ['catalog'] }),
      cache.invalidateQueries({ queryKey: ['exams'] }),
      cache.invalidateQueries({ queryKey: ['admin', admin?.id ?? null, 'overview'] }),
    ])
  }

  async function perform(task?: () => Promise<LinkReport | void>) {
    if (!allowed || lock.current || (task && disabled)) return
    lock.current = true
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (task) {
        const result = await task()
        if (result && result.failed.length) {
          setPartial(result)
        } else {
          setPartial(null)
          setMessage(c.success)
        }
      }
    } catch (err) {
      setError(catalogError(err, c))
    } finally {
      setProgress('')
      setEditor(null)
      try {
        await refresh()
        setStale(false)
      } catch {
        setStale(true)
        setMessage('')
        setError(previous => [previous, c.refreshError].filter(Boolean).join(' '))
      } finally {
        lock.current = false
        setBusy(false)
      }
    }
  }

  function link(subject: CatalogItem, targets: CatalogItem[]) {
    return linkSubject(subject, targets, c, lang, (done, total) => setProgress(done + ' / ' + total))
  }

  function openEditor(next: Editor | null) {
    setMessage('')
    setError('')
    setPartial(null)
    setEditor(next)
  }

  function selectKind(next: CatalogKind) {
    if (kind === next) return
    setKind(next)
    setSearch('')
    openEditor(null)
  }

  async function deleteRow(row: CatalogItem) {
    await perform(async () => {
      const result = await adminCatalogApi.remove(kind, row.id)
      if (!result.deleted || result.id !== row.id) throw new Error(c.changed)
    })
    setPendingDelete(null)
  }

  function renderRow(row: CatalogItem) {
    const spec = kind === 'specializations'
    return (
      <div className={spec
        ? 'flex h-full min-w-0 flex-col justify-between gap-4 rounded-lg border bg-background p-4'
        : 'flex flex-wrap items-center justify-between gap-3 p-4'}>
        <div className="min-w-0 space-y-1">
          <p className="break-words font-medium">{getLocalizedName(row, lang)}</p>
          <p className="break-all text-xs text-muted-foreground">
            <bdi dir="ltr">{row.slug}</bdi>{row.wilaya ? ' · ' + row.wilaya : ''}
          </p>
          {row._count?.subjects != null && (
            <p className="text-xs text-muted-foreground">{c.linked} ({row._count.subjects})</p>
          )}
          {kind === 'subjects' && row._count?.specializations != null && (
            <p className="text-xs text-muted-foreground">{c.specializations} ({row._count.specializations})</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {spec && (
            <Button type="button" size="sm" variant="outline" disabled={disabled}
              onClick={() => openEditor({ type: 'links', item: row })}>{c.manage}</Button>
          )}
          <Button type="button" size="sm" variant="outline" disabled={disabled}
            onClick={() => openEditor({ type: 'form', item: row })}>{c.edit}</Button>
          <Button type="button" size="sm" variant="destructive" disabled={disabled}
            onClick={() => { setError(''); setMessage(''); setPendingDelete(row) }}>
            {c.remove}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <section className="min-w-0 space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">{c.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{c.subtitle}</p>
      </header>

      <div role="group" aria-label={c.title} className="flex flex-wrap gap-2">
        {catalogKinds.map(k => (
          <Button key={k} type="button" variant={kind === k ? 'default' : 'outline'}
            aria-pressed={kind === k} disabled={busy} onClick={() => selectKind(k)}>{c[k]}</Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {kind !== 'specializations' && (
          <Input type="search" className="max-w-sm" aria-label={c.search} placeholder={c.search}
            value={search} onChange={e => setSearch(e.target.value)} />
        )}
        <Button type="button" variant="outline" disabled={busy || !allowed} onClick={() => void perform()}>
          <RefreshCw aria-hidden="true" />{c.refresh}
        </Button>
        <Button type="button" disabled={disabled || !ready || missingField}
          onClick={() => openEditor({ type: 'form' })}><Plus aria-hidden="true" />{c.create}</Button>
        {busy && <span role="status" className="flex items-center gap-2 text-sm">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          {progress ? <>{ui.linking} <bdi dir="ltr">{progress}</bdi></> : c.saving}
        </span>}
      </div>
      {missingField && !fieldQuery.isPending && (
        <p className="text-sm text-muted-foreground">{fieldQuery.isError ? c.error : ui.needField}</p>
      )}
      {message && <p role="status" className="rounded-lg border p-3 text-sm">{message}</p>}
      {error && <p role="alert" className="rounded-lg border border-red-500/30 p-3 text-sm">{error}</p>}

      {partial && (
        <div className="space-y-3 rounded-xl border border-amber-500/50 bg-amber-500/5 p-4 text-sm">
          <p role="alert" className="font-medium">{getLocalizedName(partial.subject, lang)} — {ui.partial}</p>
          <ul className="max-h-48 list-inside list-disc space-y-1 overflow-y-auto">
            {partial.failed.map(({ spec, reason }) => (
              <li key={spec.id}>{spec.field?.name && spec.field.name + ' / '}{getLocalizedName(spec, lang)} — {reason}</li>
            ))}
          </ul>
          <Button type="button" size="sm" variant="outline" disabled={disabled}
            onClick={() => void perform(() => link(partial.subject, partial.failed.map(f => f.spec)))}>
            {ui.retry} ({partial.failed.length})
          </Button>
        </div>
      )}

      {editor && (
        <div ref={editorRef} tabIndex={-1} className="scroll-mt-24 outline-none">
          {editor.type === 'form' ? (
            <CatalogForm
              key={kind + ':' + (editor.item?.id ?? 'new')}
              kind={kind} item={editor.item} fields={fields} specs={specs} c={c}
              specLoading={specQuery.isPending} specError={specQuery.isError}
              disabled={disabled} onCancel={() => openEditor(null)}
              onSave={(input, targets) => void perform(async () => {
                const saved = editor.item
                  ? await adminCatalogApi.update(kind, editor.item.id, input)
                  : await adminCatalogApi.create(kind, input)
                return kind === 'subjects' && targets.length ? link(saved, targets) : undefined
              })}
            />
          ) : (
            <RelationEditor key={editor.item.id} item={editor.item} subjects={subjects}
              subjectReady={!subjectQuery.isPending && !subjectQuery.isError}
              c={c} adminId={admin?.id ?? null} disabled={disabled} onCancel={() => openEditor(null)}
              onSave={(ids, original) => void perform(async () => {
                const latest = await adminCatalogApi.subjects(editor.item.id)
                if (!sameIds(latest.map(row => row.id), original)) throw new Error(c.changed)
                await adminCatalogApi.assign(editor.item.id, ids)
              })} />
          )}
        </div>
      )}

      {current.isPending ? <Skeleton className="h-64 rounded-xl" /> : current.isError || !current.data ? (
        <p role="alert" className="rounded-lg border p-4">{catalogError(current.error, c)}</p>
      ) : kind === 'specializations' ? (
        <SpecializationBrowser fields={fields} specs={specs} renderItem={renderRow} />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          {!rows.length ? <p className="p-8 text-center text-sm text-muted-foreground">{c.empty}</p> : (
            <ul className="divide-y">{rows.map(row => <li key={row.id}>{renderRow(row)}</li>)}</ul>
          )}
        </div>
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title={c.remove}
        description={pendingDelete
          ? [c.confirmDelete, pendingDelete.name, c.references].filter(Boolean).join('\n')
          : ''}
        confirmLabel={c.remove}
        cancelLabel={c.cancel}
        destructive
        busy={busy}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => { if (pendingDelete) void deleteRow(pendingDelete) }}
      />
    </section>
  )
}

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  cancelLabel: string
  destructive?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

function ConfirmDialog({
  open, title, description, confirmLabel, cancelLabel,
  destructive, busy, onConfirm, onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next && !busy) onCancel() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-card p-5 shadow-lg focus:outline-none"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
          <Dialog.Description className="mt-2 whitespace-pre-line break-words text-sm text-muted-foreground">
            {description}
          </Dialog.Description>

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
              {cancelLabel}
            </Button>
            <Button
              type="button"
              variant={destructive ? 'destructive' : 'default'}
              disabled={busy}
              onClick={onConfirm}
            >
              {busy && <LoaderCircle className="animate-spin" />}
              {confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function CatalogForm({
  kind, item, fields, specs, specLoading, specError, c, disabled, onCancel, onSave,
}: {
  kind: CatalogKind
  item?: CatalogItem
  fields: CatalogItem[]
  specs: CatalogItem[]
  specLoading: boolean
  specError: boolean
  c: CatalogCopy
  disabled: boolean
  onCancel: () => void
  onSave: (input: CatalogInput, targets: CatalogItem[]) => void
}) {
  const lang = useLang()
  const [name, setName] = useState(item?.name ?? '')
  const [nameAr, setNameAr] = useState(item?.nameAr ?? '')
  const [nameEn, setNameEn] = useState(item?.nameEn ?? '')
  const [slug, setSlug] = useState(item?.slug ?? '')
  const [extra, setExtra] = useState((kind === 'universities' ? item?.wilaya : item?.description) ?? '')
  const [fieldId, setFieldId] = useState(item?.field?.id ?? '')
  const [ids, setIds] = useState<string[]>([])
  const [error, setError] = useState('')
  const extraLimit = kind === 'universities' ? 100 : 2000
  const targets = specs.filter(spec => ids.includes(spec.id))
  const missing = targets.length !== ids.length
  const blocked = disabled || (kind === 'subjects' && ids.length > 0 && (specLoading || specError || missing))

  function submit(event: FormEvent) {
    event.preventDefault()
    if (blocked) return
    if (
      name.trim().length < 2 || name.trim().length > 150 ||
      nameAr.trim().length > 150 || nameEn.trim().length > 150 ||
      slug.trim().length < 2 || slug.trim().length > 100 ||
      !slugPattern.test(slug.trim()) || extra.trim().length > extraLimit ||
      (kind === 'specializations' && !item && !fields.some(field => field.id === fieldId))
    ) {
      setError(c.invalid)
      return
    }
    const input: CatalogInput = {
      name: name.trim(), nameAr: nameAr.trim() || null,
      nameEn: nameEn.trim() || null, slug: slug.trim(),
    }
    if (kind === 'universities') input.wilaya = extra.trim() || null
    else input.description = extra.trim() || null
    if (kind === 'specializations' && !item) input.fieldId = fieldId
    setError('')
    onSave(input, targets)
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
      <h2 className="font-semibold">{item ? c.edit : c.create} — {c[kind]}</h2>
      <fieldset disabled={disabled} className="grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="catalog-name">{c.name}</Label>
          <Input id="catalog-name" required minLength={2} maxLength={150} value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="catalog-slug">{c.slug}</Label>
          <Input id="catalog-slug" dir="ltr" required minLength={2} maxLength={100}
            pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={e => setSlug(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="catalog-ar">{c.nameAr} ({c.optional})</Label>
          <Input id="catalog-ar" dir="rtl" maxLength={150} value={nameAr} onChange={e => setNameAr(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="catalog-en">{c.nameEn} ({c.optional})</Label>
          <Input id="catalog-en" dir="ltr" maxLength={150} value={nameEn} onChange={e => setNameEn(e.target.value)} />
        </div>
        {kind === 'specializations' && (
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="catalog-field">{c.field}</Label>
            {item ? <p className="text-sm">{item.field?.name} — {c.immutable}</p> : (
              <select id="catalog-field" required className={selectClass} value={fieldId} onChange={e => setFieldId(e.target.value)}>
                <option value="">{c.select}</option>
                {fields.map(field => (
                  <option key={field.id} value={field.id}>{getLocalizedName(field, lang)}</option>
                ))}
              </select>
            )}
          </div>
        )}
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="catalog-extra">{kind === 'universities' ? c.wilaya : c.description} ({c.optional})</Label>
          {kind === 'universities' ? (
            <Input id="catalog-extra" value={extra} maxLength={extraLimit} onChange={e => setExtra(e.target.value)} />
          ) : (
            <textarea id="catalog-extra" className="min-h-20 w-full rounded-md border bg-background p-3 text-sm"
              value={extra} maxLength={extraLimit} onChange={e => setExtra(e.target.value)} />
          )}
        </div>
        {kind === 'subjects' && (
          <div className="min-w-0 sm:col-span-2">
            {specLoading ? <Skeleton className="h-36" /> : specError ? <p role="alert">{c.error}</p> : (
              <SpecPicker fields={fields} specs={specs} ids={ids} onChange={setIds} editing={!!item} />
            )}
            {missing && <p role="alert" className="mt-2 text-sm text-destructive">{c.changed}</p>}
          </div>
        )}
      </fieldset>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={blocked}>{c.save}</Button>
        <Button type="button" variant="outline" disabled={disabled} onClick={onCancel}>{c.cancel}</Button>
      </div>
    </form>
  )
}

type RelationProps = {
  subjects: CatalogItem[]
  c: CatalogCopy
  disabled: boolean
  onSave: (ids: string[], original: string[]) => void
}

function RelationEditor({ item, subjects, subjectReady, c, adminId, disabled, onCancel, onSave }: RelationProps & {
  item: CatalogItem
  subjectReady: boolean
  adminId: string | null
  onCancel: () => void
}) {
  const lang = useLang()
  const query = useQuery({
    queryKey: ['admin', adminId, 'catalog', 'links', item.id],
    queryFn: ({ signal }) => adminCatalogApi.subjects(item.id, signal),
    enabled: !!adminId, staleTime: 0, gcTime: 0, retry: false, refetchOnMount: 'always',
  })

  return (
    <section className="space-y-3 rounded-xl border bg-card p-5">
      <h2 className="font-semibold">{c.manage} — {getLocalizedName(item, lang)}</h2>
      <p className="text-sm text-muted-foreground">{c.relationHint}</p>
      {query.isFetching && !query.data ? <Skeleton className="h-24" /> :
        query.isError || !query.data || !subjectReady ? <p role="alert">{c.error}</p> : (
          <RelationSelection initial={query.data.map(row => row.id)} subjects={subjects}
            c={c} disabled={disabled || query.isFetching} onSave={onSave} />
        )}
      <Button type="button" variant="outline" disabled={disabled} onClick={onCancel}>{c.cancel}</Button>
    </section>
  )
}

function RelationSelection({ initial, subjects, c, disabled, onSave }: RelationProps & { initial: string[] }) {
  const lang = useLang()
  const [original] = useState(initial)
  const [ids, setIds] = useState(initial)
  const [search, setSearch] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const conflict = !sameIds(initial, original)
  const missing = ids.some(id => !subjects.some(row => row.id === id))
  const filtered = subjects.filter(row => matches(row, search))

  return (
    <div className="space-y-3">
      <Input type="search" aria-label={c.search} placeholder={c.search}
        value={search} onChange={e => setSearch(e.target.value)} />
      <p className="text-sm">{c.linked} <bdi dir="ltr">{ids.length}/{SUBJECT_LIMIT}</bdi></p>
      <fieldset disabled={disabled || conflict || missing}
        className="grid max-h-72 gap-2 overflow-y-auto rounded-lg border p-3 sm:grid-cols-2">
        {filtered.map(row => (
          <label key={row.id} className="flex items-center gap-2 rounded-md p-2 text-sm hover:bg-muted">
            <input type="checkbox" className="size-4 shrink-0 accent-primary" checked={ids.includes(row.id)}
              disabled={ids.length >= SUBJECT_LIMIT && !ids.includes(row.id)}
              onChange={() => setIds(old => toggle(old, row.id))} />
            <span className="min-w-0 break-words">{getLocalizedName(row, lang)}</span>
          </label>
        ))}
        {!filtered.length && <p className="text-sm">{subjects.length ? c.empty : c.nothing}</p>}
      </fieldset>
      {(conflict || missing) && <p role="alert" className="text-sm text-destructive">{c.changed}</p>}
      <Button type="button" disabled={disabled || conflict || missing || ids.length > SUBJECT_LIMIT || sameIds(ids, original)}
        onClick={() => setConfirmOpen(true)}>{c.save}</Button>

      <ConfirmDialog
        open={confirmOpen}
        title={c.save}
        description={c.confirmLinks}
        confirmLabel={c.save}
        cancelLabel={c.cancel}
        busy={disabled}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => { setConfirmOpen(false); onSave(ids, original) }}
      />
    </div>
  )
}