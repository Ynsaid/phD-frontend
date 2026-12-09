import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { LoaderCircle, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import SpecIcon, { SPEC_ICONS } from '@/components/common/SpecIcon'
import ConfirmDelete from '@/admin/ConfirmDelete'
import { useCatalog } from '@/data/CatalogProvider'
import type { EntityKind, EntityMap, Localized, SpecializationIcon } from '@/data/types'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLocalize } from '@/hooks/useLocale'
import { formatAcademicYear } from '@/lib/format'
import { uniqueId } from '@/lib/utils'
import AdminPageHeader from './AdminPageHeader'

const EMPTY_L: Localized = { en: '', fr: '', ar: '' }
const ENTITY_KINDS: EntityKind[] = ['fields', 'specializations', 'subjects', 'universities']

interface Row {
  id: string
  name: Localized
  secondary?: string
  usage: string
  blockedReason: string | null
}

export default function AdminCatalogPage() {
  const { t } = useTranslation()
  const L = useLocalize()
  const { data, index, deleteEntity } = useCatalog()
  const [editor, setEditor] = useState<{ kind: EntityKind; id: string | null } | null>(null)
  const [toDelete, setToDelete] = useState<{ kind: EntityKind; row: Row } | null>(null)
  useDocumentTitle(t('admin.nav.catalog'))

  const rows: Record<EntityKind, Row[]> = {
    fields: data.fields.map((f) => {
      const n = index.specsByField.get(f.id)?.length ?? 0
      return { id: f.id, name: f.name, usage: t('common.specializations', { count: n }), blockedReason: n ? t('admin.catalog.blocked.field', { count: n }) : null }
    }),
    specializations: data.specializations.map((s) => {
      const n = index.subjectsBySpec.get(s.id)?.length ?? 0
      return { id: s.id, name: s.name, secondary: L(index.fieldById.get(s.fieldId)?.name), usage: t('common.subjects', { count: n }), blockedReason: n ? t('admin.catalog.blocked.specialization', { count: n }) : null }
    }),
    subjects: data.subjects.map((s) => {
      const n = data.exams.filter((e) => e.subjectId === s.id).length
      return { id: s.id, name: s.name, secondary: L(index.specById.get(s.specializationId)?.name), usage: t('common.papers', { count: n }), blockedReason: n ? t('admin.catalog.blocked.papers', { count: n }) : null }
    }),
    universities: data.universities.map((u) => {
      const n = data.exams.filter((e) => e.universityId === u.id).length
      return { id: u.id, name: u.name, secondary: `${L(u.shortName)} · ${L(u.city)}`, usage: t('common.papers', { count: n }), blockedReason: n ? t('admin.catalog.blocked.papers', { count: n }) : null }
    }),
  }

  async function confirmDelete() {
    if (!toDelete) return
    await deleteEntity(toDelete.kind, toDelete.row.id)
    toast.success(t('admin.catalog.deleted'), { description: L(toDelete.row.name) })
    setToDelete(null)
  }

  return (
    <>
      <AdminPageHeader title={t('admin.catalog.title')} description={t('admin.catalog.description')} />
      <Tabs defaultValue="specializations">
        <TabsList className="max-w-full">
          {[...ENTITY_KINDS, 'years' as const].map((kind) => (
            <TabsTrigger key={kind} value={kind}>
              {t(`admin.catalog.tabs.${kind}`)}
              <span className="text-xs text-muted-foreground tabular">{kind === 'years' ? data.academicYears.length : rows[kind].length}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {ENTITY_KINDS.map((kind) => (
          <TabsContent key={kind} value={kind} className="mt-5">
            <div className="overflow-hidden rounded-xl border bg-card">
              <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
                <p className="text-sm text-muted-foreground">{t(`admin.catalog.hints.${kind}`)}</p>
                <Button size="sm" onClick={() => setEditor({ kind, id: null })}>
                  <Plus />
                  {t('admin.catalog.add')}
                </Button>
              </div>
              <ul className="divide-y">
                {rows[kind].map((row) => (
                  <li key={row.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{L(row.name)}</p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {row.secondary && <>{row.secondary} · </>}
                        <span lang="en">{row.name.en}</span> · <span lang="fr">{row.name.fr}</span> · <span lang="ar" dir="rtl">{row.name.ar}</span>
                      </p>
                    </div>
                    <span className="text-sm text-muted-foreground tabular sm:w-28 sm:text-end">{row.usage}</span>
                    <div className="flex gap-1 sm:justify-end">
                      <Button variant="ghost" size="icon-sm" onClick={() => setEditor({ kind, id: row.id })} aria-label={t('admin.catalog.edit', { name: L(row.name) })}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-danger" onClick={() => setToDelete({ kind, row })} aria-label={t('admin.catalog.delete', { name: L(row.name) })}>
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </TabsContent>
        ))}

        <TabsContent value="years" className="mt-5">
          <YearsPanel />
        </TabsContent>
      </Tabs>

      {editor && <EntityDialog kind={editor.kind} id={editor.id} onClose={() => setEditor(null)} />}

      <ConfirmDelete
        open={!!toDelete}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={t('admin.catalog.deleteConfirm.title', { name: toDelete ? L(toDelete.row.name) : '' })}
        description={t('admin.catalog.deleteConfirm.body')}
        blockedReason={toDelete?.row.blockedReason}
        onConfirm={() => void confirmDelete()}
      />
    </>
  )
}

function YearsPanel() {
  const { t } = useTranslation()
  const { data, setAcademicYears } = useCatalog()
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<number | null>(null)
  const counts = (year: number) => data.exams.filter((e) => e.year === year).length

  async function add(event: FormEvent) {
    event.preventDefault()
    const year = Number(value)
    if (!Number.isInteger(year) || year < 1990 || year > 2100) return setError(t('admin.catalog.years.invalid'))
    if (data.academicYears.includes(year)) return setError(t('admin.catalog.years.exists'))
    setError(null)
    await setAcademicYears([...data.academicYears, year])
    setValue('')
    toast.success(t('admin.catalog.years.added', { year: formatAcademicYear(year) }))
  }

  const blocked = toDelete !== null && counts(toDelete) > 0
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <form onSubmit={add} noValidate className="flex flex-col gap-2 border-b px-4 py-3 sm:flex-row sm:items-start">
        <div className="flex-1">
          <Label htmlFor="new-year" className="sr-only">
            {t('admin.catalog.years.label')}
          </Label>
          <Input id="new-year" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} placeholder={t('admin.catalog.years.placeholder')} aria-invalid={!!error} aria-describedby="new-year-help" className="sm:max-w-xs" />
          <p id="new-year-help" className={error ? 'mt-1.5 text-sm text-danger' : 'mt-1.5 text-xs text-muted-foreground'}>
            {error ?? t('admin.catalog.years.help')}
          </p>
        </div>
        <Button type="submit" size="sm" className="h-10">
          <Plus />
          {t('admin.catalog.years.add')}
        </Button>
      </form>
      <ul className="grid divide-y sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
        {[...data.academicYears].sort((a, b) => b - a).map((year) => (
          <li key={year} className="flex items-center justify-between gap-3 border-b px-4 py-3 sm:border-e">
            <span className="font-medium tabular">{formatAcademicYear(year)}</span>
            <span className="ms-auto text-sm text-muted-foreground">{t('common.papers', { count: counts(year) })}</span>
            <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-danger" onClick={() => setToDelete(year)} aria-label={t('admin.catalog.delete', { name: formatAcademicYear(year) })}>
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
      <ConfirmDelete
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={t('admin.catalog.deleteConfirm.title', { name: toDelete ? formatAcademicYear(toDelete) : '' })}
        description={t('admin.catalog.deleteConfirm.body')}
        blockedReason={blocked ? t('admin.catalog.blocked.papers', { count: counts(toDelete!) }) : null}
        onConfirm={() => {
          if (toDelete === null) return
          void setAcademicYears(data.academicYears.filter((y) => y !== toDelete))
          setToDelete(null)
        }}
      />
    </div>
  )
}

interface Draft {
  name: Localized
  description: Localized
  shortName: Localized
  city: Localized
  parentId: string
  icon: SpecializationIcon
  aliases: string
}

function EntityDialog({ kind, id, onClose }: { kind: EntityKind; id: string | null; onClose: () => void }) {
  const { t } = useTranslation()
  const L = useLocalize()
  const { data, saveEntity } = useCatalog()
  const existing = id ? (data[kind] as Array<EntityMap[EntityKind]>).find((e) => e.id === id) : undefined
  const [draft, setDraft] = useState<Draft>(() => {
    const e = existing as Partial<EntityMap['specializations'] & EntityMap['subjects'] & EntityMap['universities'] & EntityMap['fields']> | undefined
    return {
      name: e?.name ?? EMPTY_L,
      description: e?.description ?? EMPTY_L,
      shortName: e?.shortName ?? EMPTY_L,
      city: e?.city ?? EMPTY_L,
      parentId: e?.fieldId ?? e?.specializationId ?? (kind === 'specializations' ? (data.fields[0]?.id ?? '') : ''),
      icon: e?.icon ?? 'book',
      aliases: e?.aliases?.join(', ') ?? '',
    }
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!draft.name.en.trim() || !draft.name.fr.trim() || !draft.name.ar.trim()) next.name = t('admin.catalog.errors.names')
    if ((kind === 'specializations' || kind === 'subjects') && !draft.parentId) next.parent = t('admin.catalog.errors.parent')
    if (kind === 'universities' && !draft.shortName.fr.trim()) next.shortName = t('admin.catalog.errors.shortName')
    setErrors(next)
    if (Object.keys(next).length) return

    setSaving(true)
    const name = { en: draft.name.en.trim(), fr: draft.name.fr.trim(), ar: draft.name.ar.trim() }
    const newId = existing?.id ?? uniqueId(name.en, (data[kind] as Array<{ id: string }>).map((e) => e.id))
    const slug = (existing as { slug?: string } | undefined)?.slug ?? newId
    const fill = (l: Localized, fallback: string) => ({ en: l.en.trim() || fallback, fr: l.fr.trim() || fallback, ar: l.ar.trim() || fallback })
    const entity =
      kind === 'fields'
        ? { id: newId, slug, name, description: draft.description }
        : kind === 'specializations'
          ? { id: newId, slug, name, description: draft.description, fieldId: draft.parentId, icon: draft.icon }
          : kind === 'subjects'
            ? { id: newId, slug, name, specializationId: draft.parentId, aliases: draft.aliases.split(',').map((a) => a.trim()).filter(Boolean) }
            : { id: newId, slug, name, shortName: fill(draft.shortName, draft.shortName.fr.trim()), city: fill(draft.city, draft.city.fr.trim()) }
    await saveEntity(kind, entity as EntityMap[typeof kind])
    toast.success(existing ? t('admin.catalog.updated') : t('admin.catalog.created'), { description: L(name) })
    onClose()
  }

  const parentOptions = kind === 'specializations' ? data.fields : kind === 'subjects' ? data.specializations : []

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <form onSubmit={submit} noValidate className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{t(existing ? 'admin.catalog.editTitle' : 'admin.catalog.addTitle', { kind: t(`admin.catalog.singular.${kind}`) })}</DialogTitle>
            <DialogDescription>{t('admin.catalog.dialogHint')}</DialogDescription>
          </DialogHeader>

          <LocalizedFields id="name" label={t('admin.catalog.fields.name')} value={draft.name} onChange={(v) => set('name', v)} error={errors.name} />

          {kind === 'universities' && (
            <>
              <LocalizedFields id="short" label={t('admin.catalog.fields.shortName')} value={draft.shortName} onChange={(v) => set('shortName', v)} error={errors.shortName} />
              <LocalizedFields id="city" label={t('admin.catalog.fields.city')} value={draft.city} onChange={(v) => set('city', v)} />
            </>
          )}

          {(kind === 'specializations' || kind === 'subjects') && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="entity-parent">{kind === 'specializations' ? t('admin.form.fields.field') : t('admin.form.fields.specialization')}</Label>
                <Select value={draft.parentId} onValueChange={(v) => set('parentId', v)}>
                  <SelectTrigger id="entity-parent" aria-invalid={!!errors.parent}>
                    <SelectValue placeholder={t('admin.form.select')} />
                  </SelectTrigger>
                  <SelectContent>
                    {parentOptions.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {L(p.name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.parent && <p className="text-sm text-danger">{errors.parent}</p>}
              </div>
              {kind === 'specializations' ? (
                <div className="grid gap-2">
                  <Label htmlFor="entity-icon">{t('admin.catalog.fields.icon')}</Label>
                  <Select value={draft.icon} onValueChange={(v) => set('icon', v as SpecializationIcon)}>
                    <SelectTrigger id="entity-icon">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(SPEC_ICONS) as SpecializationIcon[]).map((icon) => (
                        <SelectItem key={icon} value={icon}>
                          <span className="flex items-center gap-2">
                            <SpecIcon icon={icon} size="sm" className="size-6 [&_svg]:size-3.5" />
                            {icon}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="grid gap-2">
                  <Label htmlFor="entity-aliases">
                    {t('admin.catalog.fields.aliases')}
                    <span className="font-normal text-muted-foreground">{t('common.optional')}</span>
                  </Label>
                  <Input id="entity-aliases" value={draft.aliases} onChange={(e) => set('aliases', e.target.value)} placeholder="ML, SGBD, …" />
                </div>
              )}
            </div>
          )}

          {(kind === 'fields' || kind === 'specializations') && (
            <LocalizedFields id="desc" label={t('admin.catalog.fields.description')} value={draft.description} onChange={(v) => set('description', v)} optional />
          )}

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <LoaderCircle className="animate-spin" />}
              {t('common.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function LocalizedFields({ id, label, value, onChange, error, optional }: { id: string; label: string; value: Localized; onChange: (v: Localized) => void; error?: string; optional?: boolean }): ReactNode {
  const { t } = useTranslation()
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 flex items-center gap-2 text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-muted-foreground">{t('common.optional')}</span>}
      </legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {(['en', 'fr', 'ar'] as const).map((code) => (
          <div key={code} className="relative">
            <Label htmlFor={`${id}-${code}`} className="sr-only">
              {label} ({t(`languages.${code}`)})
            </Label>
            <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-muted-foreground uppercase" aria-hidden>
              {code}
            </span>
            <Input
              id={`${id}-${code}`}
              value={value[code]}
              lang={code}
              dir={code === 'ar' ? 'rtl' : 'ltr'}
              onChange={(e) => onChange({ ...value, [code]: e.target.value })}
              aria-invalid={!!error && !value[code].trim()}
              className="ps-10"
            />
          </div>
        ))}
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
    </fieldset>
  )
}
