import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useQueries } from '@tanstack/react-query'
import { ArrowLeft, LoaderCircle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminAuth } from '@/admin/AdminAuth'
import { documentError, useDocumentCopy } from '@/admin/documents-copy'
import { useAdminDocument, useAdminDocumentMutation } from '@/hooks/queries/useAdminDocuments'
import { catalogKeys, useSpecializations, useUniversities } from '@/hooks/queries/useCatalog'
import { catalogApi } from '@/api/catalog.api'
import type { ApiAdminExam, CreateExamInput, DocumentLanguage } from '@/api/types'
import AdminFileManager from '@/components/admin/AdminFileManager'
import { useFileCopy } from '@/admin/file-copy'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang } from '@/hooks/useLocale'
import { getLocalizedName } from '@/lib/localization'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const languages: DocumentLanguage[] = ['ar', 'fr', 'en', 'mixed']
const selectClass = 'h-10 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-50'

export default function AdminDocumentFormPage() {
  const { examId } = useParams()
  const c = useDocumentCopy()
  const valid = !examId || uuid.test(examId)
  const query = useAdminDocument(examId ?? '', !!examId && valid)
  useDocumentTitle(examId ? c.edit : c.create)

  return <section className="space-y-5">
    <Button variant="ghost" asChild><Link to="/admin/documents"><ArrowLeft className="rtl:rotate-180" />{c.back}</Link></Button>
    <h1 className="text-2xl font-semibold">{examId ? c.edit : c.create}</h1>
    {!valid ? <p role="alert">{c.invalidId}</p> :
      !examId ? <DocumentForm key="new" /> :
      query.isPending ? <Skeleton className="h-96 rounded-xl" /> :
      query.isError || !query.data ? <div role="alert" className="space-y-3 rounded-xl border p-5">
        <p>{documentError(query.error,c)}</p><Button variant="outline" onClick={() => void query.refetch()}><RefreshCw />{c.refresh}</Button>
      </div> :
      query.data.status !== 'DRAFT' ? <div className="space-y-2 rounded-xl border p-5"><p className="font-medium">{query.data.title}</p><p>{c.noEdit}</p></div> :
      <DocumentForm key={query.data.id} exam={query.data} />}
  </section>
}

function DocumentForm({ exam }: { exam?: ApiAdminExam }) {
  const c = useDocumentCopy()
  const fileCopy = useFileCopy()
  const lang = useLang()
  const { pending } = useAdminAuth()
  const navigate = useNavigate()
  const mutation = useAdminDocumentMutation()
  const lock = useRef(false)
  const [title, setTitle] = useState(exam?.title ?? '')
  const [description, setDescription] = useState(exam?.description ?? '')
  const [year, setYear] = useState(String(exam?.academicYearStart ?? new Date().getFullYear()))
  const [language, setLanguage] = useState<DocumentLanguage | ''>(
    languages.includes(exam?.language as DocumentLanguage) ? exam!.language as DocumentLanguage : '',
  )
  const [universityId, setUniversityId] = useState(exam?.universityId ?? '')
  const [subjectId, setSubjectId] = useState(exam?.subjectId ?? '')
  const [specIds, setSpecIds] = useState<string[]>(exam?.specializations.map(s => s.specializationId) ?? [])
  const [validation, setValidation] = useState('')
  const [fileBusy, setFileBusy] = useState(false)

  const specializations = useSpecializations()
  const universities = useUniversities()
  const selected = (specializations.data ?? []).filter(s => specIds.includes(s.id))

  // A subject must be linked to every chosen specialization (many-to-many).
  const subjectQueries = useQueries({
    queries: selected.map(spec => ({
      queryKey: catalogKeys.subjects({ field: spec.field.slug, specialization: spec.slug }),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        catalogApi.getSubjects({ field: spec.field.slug, specialization: spec.slug }, signal),
      staleTime: 0,
    })),
  })
  const catalogLoading = specializations.isPending || universities.isPending || subjectQueries.some(q => q.isPending)
  const catalogError = specializations.isError || universities.isError || subjectQueries.some(q => q.isError)
  const commonSubjects = selected.length && selected.length === specIds.length && !catalogLoading && !catalogError
    ? (subjectQueries[0]?.data ?? []).filter(subject =>
        subjectQueries.every(q => q.data?.some(item => item.id === subject.id)))
    : []
  const subjectValid = commonSubjects.some(subject => subject.id === subjectId)
  const universityValid = universities.data?.some(u => u.id === universityId) ?? false
  const busy = mutation.isPending || !!pending || fileBusy

  function toggleSpecialization(id: string) {
    setSpecIds(ids => ids.includes(id) ? ids.filter(x => x !== id) : ids.length < 10 ? [...ids,id] : ids)
    setValidation('')
  }

  function retryCatalog() {
    void Promise.all([
      specializations.refetch(), universities.refetch(),
      ...subjectQueries.map(q => q.refetch()),
    ])
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (lock.current || busy) return
    setValidation('')
    mutation.reset()
    const academicYearStart = Number(year)
    if (title.trim().length < 3 || title.trim().length > 200 || description.trim().length > 2000 ||
        !Number.isInteger(academicYearStart) || academicYearStart < 1900 || academicYearStart > 2100 ||
        selected.length !== specIds.length || specIds.length < 1 || specIds.length > 10 ||
        !subjectValid || !universityValid || catalogLoading || catalogError) {
      setValidation(c.validation)
      return
    }

    const input: CreateExamInput = {
      title: title.trim(),
      description: description.trim() || null,
      academicYearStart,
      language: language || null,
      universityId,
      subjectId,
      specializationIds: specIds,
    }

    lock.current = true
    try {
      const saved = await mutation.mutateAsync(exam ? { kind: 'update', id: exam.id, input } : { kind: 'create', input })
      if (!exam && saved?.id) navigate(`/admin/documents/${encodeURIComponent(saved.id)}/edit`, { replace: true })
      else navigate('/admin/documents', { replace: true })
    } catch { /* Display mutation.error below. */ }
    finally { lock.current = false }
  }

  return <div className="space-y-5">
    <form onSubmit={submit} className="space-y-5 rounded-xl border bg-card p-5 sm:p-6">
      <div className="grid gap-2">
        <Label htmlFor="exam-title">{c.titleLabel}</Label>
        <Input id="exam-title" value={title} onChange={e => setTitle(e.target.value)} minLength={3} maxLength={200} required disabled={busy} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="exam-description">{c.description} ({c.optional})</Label>
        <textarea id="exam-description" className="min-h-24 w-full rounded-md border bg-background p-3 text-sm" value={description}
          onChange={e => setDescription(e.target.value)} maxLength={2000} disabled={busy} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="exam-year">{c.year}</Label>
          <Input id="exam-year" type="number" min={1900} max={2100} step={1} value={year} onChange={e => setYear(e.target.value)} required disabled={busy} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="exam-language">{c.language}</Label>
          <select id="exam-language" className={selectClass} value={language} onChange={e => setLanguage(e.target.value as DocumentLanguage | '')} disabled={busy}>
            <option value="">{c.optional}</option><option value="ar">العربية</option><option value="fr">Français</option><option value="en">English</option><option value="mixed">AR / FR / EN</option>
          </select>
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="exam-university">{c.university}</Label>
        <select id="exam-university" className={selectClass} value={universityId} onChange={e => setUniversityId(e.target.value)} required disabled={busy || universities.isPending || universities.isError}>
          <option value="">{c.choose}</option>
          {universities.data?.map(u => <option key={u.id} value={u.id}>{getLocalizedName(u,lang)}</option>)}
        </select>
      </div>
      <fieldset className="space-y-3" disabled={busy || specializations.isPending || specializations.isError}>
        <legend className="text-sm font-medium">{c.specializations} ({specIds.length}/10)</legend>
        <p className="text-xs text-muted-foreground">{c.specHint}</p>
        <div className="grid max-h-64 gap-2 overflow-y-auto rounded-lg border p-3 sm:grid-cols-2">
          {specializations.data?.map(spec => <label key={spec.id} className="flex items-start gap-2 rounded p-2 text-sm hover:bg-muted/30">
            <input type="checkbox" className="mt-1" checked={specIds.includes(spec.id)} disabled={specIds.length >= 10 && !specIds.includes(spec.id)} onChange={() => toggleSpecialization(spec.id)} />
            <span>{getLocalizedName(spec,lang)}<span className="block text-xs text-muted-foreground">{spec.field.name}</span></span>
          </label>)}
        </div>
      </fieldset>
      <div className="grid gap-2">
        <Label htmlFor="exam-subject">{c.subject}</Label>
        <select id="exam-subject" className={selectClass} value={subjectValid ? subjectId : ''} onChange={e => setSubjectId(e.target.value)} required disabled={busy || catalogLoading || catalogError || !commonSubjects.length}>
          <option value="">{c.choose}</option>
          {commonSubjects.map(subject => <option key={subject.id} value={subject.id}>{getLocalizedName(subject,lang)}</option>)}
        </select>
        {!specIds.length ? <p className="text-xs text-muted-foreground">{c.selectSpec}</p> :
          !catalogLoading && !catalogError && !commonSubjects.length ? <p className="text-xs text-muted-foreground">{c.noCommon}</p> : null}
      </div>
      {catalogError || (!catalogLoading && (!specializations.data?.length || !universities.data?.length)) ? <div role="alert" className="space-y-2 rounded-lg border p-3"><p className="text-sm">{c.noCatalog}</p><Button type="button" variant="outline" onClick={retryCatalog}>{c.refresh}</Button></div> : null}
      {catalogLoading && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />{c.subject}</p>}
      {validation && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{validation}</p>}
      {mutation.isError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{documentError(mutation.error,c)}</p>}
      <div className="flex flex-wrap gap-2 border-t pt-4">
        <Button type="submit" disabled={busy || catalogLoading || catalogError || !subjectValid || !universityValid}>
          {mutation.isPending && <LoaderCircle className="animate-spin" />}{c.save}
        </Button>
        {!busy && <Button variant="outline" asChild><Link to="/admin/documents">{c.back}</Link></Button>}
      </div>
    </form>
    {exam ? <AdminFileManager exam={exam} disabled={mutation.isPending || !!pending} onBusyChange={setFileBusy} /> :
      <p className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">{fileCopy.saveFirst}</p>}
  </div>
}
