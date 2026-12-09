import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowLeft, CircleAlert, Info, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import FileDropzone, { useSimulatedUpload } from '@/admin/FileDropzone'
import { useCatalog } from '@/data/CatalogProvider'
import type { DocumentLanguage, ExamPaper } from '@/data/types'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang, useLocalize } from '@/hooks/useLocale'
import { formatAcademicYear, formatBytes } from '@/lib/format'
import { uniqueId } from '@/lib/utils'
import { NotFoundContent } from '../NotFoundPage'
import AdminPageHeader from './AdminPageHeader'

type FieldKey = 'title' | 'field' | 'specialization' | 'subject' | 'university' | 'year' | 'paper' | 'uploads' | 'duplicate'

export default function AdminDocumentFormPage() {
  const { examId } = useParams()
  const { data } = useCatalog()
  const { t } = useTranslation()
  const editing = examId ? data.exams.find((e) => e.id === examId) : undefined
  if (examId && !editing) return <NotFoundContent title={t('admin.form.notFound')} />
  return <DocumentForm key={editing?.id ?? 'new'} editing={editing} />
}

function DocumentForm({ editing }: { editing?: ExamPaper }) {
  const { t } = useTranslation()
  const L = useLocalize()
  const lang = useLang()
  const navigate = useNavigate()
  const { data, index, saveExam } = useCatalog()
  useDocumentTitle(editing ? t('admin.form.editTitle') : t('admin.form.newTitle'))

  const initialSubject = editing ? index.subjectById.get(editing.subjectId) : undefined
  const initialSpec = initialSubject ? index.specById.get(initialSubject.specializationId) : undefined

  const [title, setTitle] = useState(editing?.title ?? '')
  const [description, setDescription] = useState(editing?.description ?? '')
  const [docLanguage, setDocLanguage] = useState<DocumentLanguage>(editing?.language ?? 'fr')
  const [fieldId, setFieldId] = useState(initialSpec?.fieldId ?? (data.fields.length === 1 ? data.fields[0].id : ''))
  const [specializationId, setSpecializationId] = useState(initialSpec?.id ?? '')
  const [subjectId, setSubjectId] = useState(editing?.subjectId ?? '')
  const [universityId, setUniversityId] = useState(editing?.universityId ?? '')
  const [year, setYear] = useState(editing ? String(editing.year) : '')
  const [status, setStatus] = useState<'draft' | 'published'>(editing?.published ? 'published' : 'draft')
  const [removeSolution, setRemoveSolution] = useState(false)
  const paper = useSimulatedUpload()
  const solution = useSimulatedUpload()
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({})
  const [saving, setSaving] = useState(false)
  const summaryRef = useRef<HTMLDivElement>(null)

  const specs = useMemo(() => data.specializations.filter((s) => s.fieldId === fieldId), [data.specializations, fieldId])
  const subjects = useMemo(() => data.subjects.filter((s) => s.specializationId === specializationId), [data.subjects, specializationId])
  const years = useMemo(() => [...data.academicYears].sort((a, b) => b - a), [data.academicYears])
  const uploading = paper.state?.status === 'uploading' || solution.state?.status === 'uploading'

  function validate() {
    const next: Partial<Record<FieldKey, string>> = {}
    if (title.trim().length < 8) next.title = t('admin.form.errors.title')
    if (!fieldId) next.field = t('admin.form.errors.required', { field: t('admin.form.fields.field') })
    if (!specializationId) next.specialization = t('admin.form.errors.required', { field: t('admin.form.fields.specialization') })
    if (!subjectId) next.subject = t('admin.form.errors.required', { field: t('admin.form.fields.subject') })
    if (!universityId) next.university = t('admin.form.errors.required', { field: t('admin.form.fields.university') })
    if (!year) next.year = t('admin.form.errors.required', { field: t('admin.form.fields.year') })
    if (!editing && !paper.state) next.paper = t('admin.form.errors.paper')
    if (uploading) next.uploads = t('admin.form.errors.uploading')
    const duplicate = data.exams.find((e) => e.id !== editing?.id && e.subjectId === subjectId && e.universityId === universityId && String(e.year) === year)
    if (subjectId && universityId && year && duplicate) next.duplicate = t('admin.form.errors.duplicate', { title: duplicate.title })
    return next
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length) {
      requestAnimationFrame(() => summaryRef.current?.focus())
      return
    }
    setSaving(true)
    const now = new Date().toISOString()
    const university = index.uniById.get(universityId)!
    const id = editing?.id ?? uniqueId(`${university.slug}-${year}-${subjectId}`, data.exams.map((e) => e.id))
    const keepSolution = !!editing?.hasSolution && !removeSolution
    const exam: ExamPaper = {
      id,
      title: title.trim(),
      description: description.trim(),
      language: docLanguage,
      subjectId,
      universityId,
      year: Number(year),
      published: status === 'published',
      pages: paper.state ? null : (editing?.pages ?? null),
      fileSize: paper.state?.file.size ?? editing?.fileSize ?? 0,
      fileAvailable: paper.state ? true : (editing?.fileAvailable ?? false),
      hasSolution: !!solution.state || keepSolution,
      paperKey: paper.state ? `papers/${id}.pdf` : (editing?.paperKey ?? null),
      solutionKey: solution.state ? `solutions/${id}.pdf` : keepSolution ? (editing?.solutionKey ?? null) : null,
      isSample: paper.state ? false : (editing?.isSample ?? false),
      downloadCount: editing?.downloadCount ?? null,
      addedAt: editing?.addedAt ?? now,
      updatedAt: now,
    }
    try {
      await saveExam(exam, { paper: paper.state?.file, solution: solution.state?.file })
      toast.success(editing ? t('admin.form.updated') : t('admin.form.created'), { description: exam.title })
      navigate('/admin/documents')
    } catch {
      toast.error(t('admin.form.saveFailed'))
      setSaving(false)
    }
  }

  const errorList = Object.entries(errors) as Array<[FieldKey, string]>
  const fieldTargets: Partial<Record<FieldKey, string>> = {
    title: 'doc-title',
    field: 'doc-field',
    specialization: 'doc-specialization',
    subject: 'doc-subject',
    university: 'doc-university',
    year: 'doc-year',
    paper: 'doc-paper',
  }

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ms-3 mb-3 text-muted-foreground">
        <Link to="/admin/documents">
          <ArrowLeft className="rtl:rotate-180" />
          {t('admin.nav.documents')}
        </Link>
      </Button>
      <AdminPageHeader title={editing ? t('admin.form.editTitle') : t('admin.form.newTitle')} description={t('admin.form.description')} />

      <form onSubmit={submit} noValidate className="space-y-6 pb-24">
        {errorList.length > 0 && (
          <div ref={summaryRef} tabIndex={-1} role="alert" className="rounded-xl border border-destructive/30 bg-danger-soft p-4 outline-none">
            <p className="flex items-center gap-2 text-sm font-semibold text-danger">
              <CircleAlert className="size-4" aria-hidden />
              {t('admin.form.errorSummary', { count: errorList.length })}
            </p>
            <ul className="mt-2 list-disc space-y-1 ps-9 text-sm text-foreground/90">
              {errorList.map(([key, message]) => (
                <li key={key}>
                  {fieldTargets[key] ? (
                    <a href={`#${fieldTargets[key]}`} className="underline underline-offset-2" onClick={(e) => { e.preventDefault(); document.getElementById(fieldTargets[key]!)?.focus() }}>
                      {message}
                    </a>
                  ) : (
                    message
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <FormSection title={t('admin.form.sections.details')}>
          <Field id="doc-title" label={t('admin.form.fields.title')} hint={t('admin.form.hints.title')} error={errors.title}>
            <Input id="doc-title" value={title} onChange={(e) => setTitle(e.target.value)} dir="auto" aria-invalid={!!errors.title} aria-describedby="doc-title-hint" placeholder={t('admin.form.placeholders.title')} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="doc-language" label={t('admin.form.fields.language')}>
              <Select value={docLanguage} onValueChange={(v) => setDocLanguage(v as DocumentLanguage)}>
                <SelectTrigger id="doc-language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(['fr', 'en', 'ar'] as const).map((code) => (
                    <SelectItem key={code} value={code}>
                      {t(`languages.${code}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field id="doc-description" label={t('admin.form.fields.description')} optional>
            <Textarea id="doc-description" value={description} onChange={(e) => setDescription(e.target.value)} dir="auto" placeholder={t('admin.form.placeholders.description')} />
          </Field>
        </FormSection>

        <FormSection title={t('admin.form.sections.classification')}>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field id="doc-field" label={t('admin.form.fields.field')} error={errors.field}>
              <Select
                value={fieldId}
                onValueChange={(v) => {
                  setFieldId(v)
                  setSpecializationId('')
                  setSubjectId('')
                }}
              >
                <SelectTrigger id="doc-field" aria-invalid={!!errors.field}>
                  <SelectValue placeholder={t('admin.form.select')} />
                </SelectTrigger>
                <SelectContent>
                  {data.fields.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {L(f.name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="doc-specialization" label={t('admin.form.fields.specialization')} error={errors.specialization}>
              <Select
                value={specializationId}
                onValueChange={(v) => {
                  setSpecializationId(v)
                  setSubjectId('')
                }}
                disabled={!fieldId}
              >
                <SelectTrigger id="doc-specialization" aria-invalid={!!errors.specialization}>
                  <SelectValue placeholder={fieldId ? t('admin.form.select') : t('admin.form.selectFieldFirst')} />
                </SelectTrigger>
                <SelectContent>
                  {specs.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {L(s.name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="doc-subject" label={t('admin.form.fields.subject')} error={errors.subject}>
              <Select value={subjectId} onValueChange={setSubjectId} disabled={!specializationId}>
                <SelectTrigger id="doc-subject" aria-invalid={!!errors.subject}>
                  <SelectValue placeholder={specializationId ? t('admin.form.select') : t('admin.form.selectSpecFirst')} />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {L(s.name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="doc-university" label={t('admin.form.fields.university')} error={errors.university}>
              <Select value={universityId} onValueChange={setUniversityId}>
                <SelectTrigger id="doc-university" aria-invalid={!!errors.university}>
                  <SelectValue placeholder={t('admin.form.select')} />
                </SelectTrigger>
                <SelectContent>
                  {data.universities.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {L(u.shortName)} — {L(u.name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="doc-year" label={t('admin.form.fields.year')} error={errors.year}>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger id="doc-year" aria-invalid={!!errors.year}>
                  <SelectValue placeholder={t('admin.form.select')} />
                </SelectTrigger>
                <SelectContent>
                  {years.map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      {formatAcademicYear(y)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          {errors.duplicate && (
            <p className="flex items-start gap-2 rounded-lg bg-warning-soft p-3 text-sm text-foreground/90">
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              {errors.duplicate}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            {t('admin.form.catalogHint')}{' '}
            <Link to="/admin/catalog" className="font-medium text-brand hover:underline">
              {t('admin.nav.catalog')}
            </Link>
          </p>
        </FormSection>

        <FormSection title={t('admin.form.sections.files')}>
          <Field id="doc-paper" label={t('admin.form.fields.paper')} error={errors.paper ?? (errors.uploads && paper.state?.status === 'uploading' ? errors.uploads : undefined)}>
            <FileDropzone
              id="doc-paper"
              value={paper.state}
              existingLabel={editing?.paperKey ? `${editing.paperKey.split('/').pop()} · ${formatBytes(editing.fileSize, lang)}` : null}
              onFile={paper.start}
              onRemove={paper.clear}
            />
          </Field>
          <Field id="doc-solution" label={t('admin.form.fields.solution')} optional>
            {editing?.hasSolution && !removeSolution && !solution.state ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border bg-card p-3.5 text-sm">
                <span className="truncate">{editing.solutionKey?.split('/').pop() ?? t('admin.form.solutionAttached')}</span>
                <Button variant="ghost" size="sm" onClick={() => setRemoveSolution(true)}>
                  {t('admin.form.removeSolution')}
                </Button>
              </div>
            ) : (
              <FileDropzone id="doc-solution" value={solution.state} onFile={solution.start} onRemove={solution.clear} />
            )}
          </Field>
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="mt-px size-3.5 shrink-0" aria-hidden />
            {t('admin.form.storageNote')}
          </p>
        </FormSection>

        <FormSection title={t('admin.form.sections.publication')}>
          <RadioGroup value={status} onValueChange={(v) => setStatus(v as 'draft' | 'published')} className="grid gap-3 sm:grid-cols-2" aria-label={t('admin.form.sections.publication')}>
            {(['draft', 'published'] as const).map((value) => (
              <Label
                key={value}
                htmlFor={`status-${value}`}
                className="cursor-pointer items-start rounded-xl border p-4 font-normal transition-colors hover:bg-accent/50 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-brand-soft/50"
              >
                <RadioGroupItem id={`status-${value}`} value={value} className="mt-0.5" />
                <span>
                  <span className="block font-medium">{t(`admin.status.${value}`)}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{t(`admin.form.statusHint.${value}`)}</span>
                </span>
              </Label>
            ))}
          </RadioGroup>
        </FormSection>

        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 backdrop-blur lg:start-64">
          <div className="mx-auto flex max-w-6xl items-center justify-end gap-2 px-4 py-3 pb-safe sm:px-6 lg:px-8">
            {uploading && <span className="me-auto text-sm text-muted-foreground">{t('admin.form.waitingUploads')}</span>}
            <Button asChild variant="outline">
              <Link to="/admin/documents">{t('common.cancel')}</Link>
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <LoaderCircle className="animate-spin" />}
              {editing ? t('admin.form.save') : t('admin.form.create')}
            </Button>
          </div>
        </div>
      </form>
    </>
  )
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-5 sm:p-6">
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  )
}

function Field({ id, label, hint, error, optional, children }: { id: string; label: string; hint?: string; error?: string; optional?: boolean; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground">{t('common.optional')}</span>}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
