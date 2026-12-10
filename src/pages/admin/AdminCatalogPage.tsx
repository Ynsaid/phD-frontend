import { useRef, useState, type FormEvent } from 'react'
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, RefreshCw, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminAuth } from '@/admin/AdminAuth'
import { catalogError, useCatalogCopy, type CatalogCopy } from '@/admin/catalog-copy'
import { adminCatalogApi, catalogKinds, type CatalogKind, type CatalogItem, type CatalogInput } from '@/api/admin-catalog.api'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useLang } from '@/hooks/useLocale'
import { getLocalizedName } from '@/lib/localization'

type Editor = { type:'form'; item?: CatalogItem } | { type:'links'; item:CatalogItem }
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const selectClass = 'h-10 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-50'
const matches = (row: CatalogItem, search: string) =>
  [row.name,row.nameAr,row.nameEn,row.slug].some(v => v?.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
const sameIds = (a: string[],b: string[]) => a.length === b.length && a.every(id => b.includes(id))

export default function AdminCatalogPage() {
  const c = useCatalogCopy()
  const lang = useLang()
  useDocumentTitle(c.title)
  const { admin,status,pending } = useAdminAuth()
  const allowed = status === 'authenticated' && !!admin && !pending
  const cache = useQueryClient()
  const prefix = ['admin',admin?.id ?? null,'catalog'] as const
  const [kind,setKind] = useState<CatalogKind>('fields')
  const [search,setSearch] = useState('')
  const [editor,setEditor] = useState<Editor | null>(null)
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const [error,setError] = useState('')
  const [stale,setStale] = useState(false)
  const lock = useRef(false)
  const queries = useQueries({ queries: catalogKinds.map(k => ({
    queryKey:[...prefix,k], queryFn:({signal}:{signal:AbortSignal}) => adminCatalogApi.list(k,signal),
    enabled:allowed, staleTime:0, gcTime:0, retry:false,
  })) })
  const current = queries[catalogKinds.indexOf(kind)]
  const fields = queries[0].data ?? []
  const subjects = queries[2].data ?? []
  const disabled = busy || !allowed || stale
  const ready = !current.isPending && !current.isError && !!current.data
  const rows = (current.data ?? []).filter(row => matches(row,search))

  async function refresh() {
    await Promise.all([
      cache.invalidateQueries({queryKey:prefix}, {throwOnError:true}),
      cache.invalidateQueries({queryKey:['catalog']}),
      cache.invalidateQueries({queryKey:['exams']}),
      cache.invalidateQueries({queryKey:['admin',admin?.id ?? null,'overview']}),
    ])
  }
  async function perform(task:()=>Promise<unknown>) {
    if (disabled || lock.current) return
    lock.current = true; setBusy(true); setError(''); setMessage('')
    try {
      await task()
      setEditor(null)
      setMessage(c.success)
    } catch (err) {
      setError(catalogError(err,c))
      // A network failure can leave an uncertain write. Reopen with fresh server data.
      setEditor(null)
    } finally {
      try { await refresh(); setStale(false) }
      catch { setStale(true); setError(c.refreshError) }
      lock.current = false; setBusy(false)
    }
  }
  async function reload() {
    if (!allowed || lock.current) return
    lock.current = true; setBusy(true); setEditor(null); setError(''); setMessage('')
    try { await refresh(); setStale(false) }
    catch { setStale(true); setError(c.refreshError) }
    finally { lock.current = false; setBusy(false) }
  }
  function selectKind(k:CatalogKind) {
    setKind(k); setEditor(null); setSearch(''); setError(''); setMessage('')
  }

  return <section className="space-y-5">
    <header><h1 className="text-2xl font-semibold">{c.title}</h1><p className="mt-1 text-sm text-muted-foreground">{c.subtitle}</p></header>
    <div role="group" aria-label={c.title} className="flex flex-wrap gap-2">
      {catalogKinds.map(k => <Button key={k} variant={kind===k?'default':'outline'} aria-pressed={kind===k} disabled={busy} onClick={()=>selectKind(k)}>{c[k]}</Button>)}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <Input className="max-w-sm" aria-label={c.search} placeholder={c.search} value={search} onChange={e=>setSearch(e.target.value)} />
      <Button variant="outline" disabled={busy || !allowed} onClick={()=>void reload()}><RefreshCw />{c.refresh}</Button>
      <Button disabled={disabled || !ready || (kind==='specializations' && (queries[0].isError || !fields.length))} onClick={()=>setEditor({type:'form'})}><Plus />{c.create}</Button>
      {busy && <LoaderCircle className="size-4 animate-spin" aria-label={c.saving}/>}
    </div>
    {message && <p role="status" className="rounded-lg border p-3 text-sm">{message}</p>}
    {error && <p role="alert" className="rounded-lg border border-red-500/30 p-3 text-sm">{error}</p>}
    {editor?.type==='form' && <CatalogForm key={kind+':'+(editor.item?.id ?? 'new')} kind={kind} item={editor.item} fields={fields} c={c} disabled={disabled}
      onCancel={()=>setEditor(null)} onSave={input=>void perform(()=>editor.item ? adminCatalogApi.update(kind,editor.item.id,input) : adminCatalogApi.create(kind,input))}/>}
    {editor?.type==='links' && <RelationEditor key={editor.item.id} item={editor.item} subjects={subjects} subjectReady={!queries[2].isPending&&!queries[2].isError} c={c}
      adminId={admin?.id ?? null} disabled={disabled} onCancel={()=>setEditor(null)} onSave={(ids,initial)=>void perform(async()=>{
        const latest = await adminCatalogApi.subjects(editor.item.id)
        if (!sameIds(latest.map(s=>s.id),initial)) throw new Error(c.changed)
        await adminCatalogApi.assign(editor.item.id,ids)
      })}/>}
    {current.isPending ? <Skeleton className="h-64 rounded-xl"/> : current.isError || !current.data ?
      <p role="alert" className="rounded-lg border p-4">{catalogError(current.error,c)}</p> :
      <div className="overflow-hidden rounded-xl border bg-card">
        {!rows.length ? <p className="p-8 text-center text-sm text-muted-foreground">{c.empty}</p> :
          <ul className="divide-y">{rows.map(row=><li key={row.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0"><p className="break-words font-medium">{getLocalizedName(row,lang)}</p>
              <p className="break-all text-xs text-muted-foreground">{row.slug}{row.field ? ' · '+row.field.name : ''}{row.wilaya?' · '+row.wilaya:''}</p>
              {row._count?.subjects != null && <p className="text-xs text-muted-foreground">{c.linked}: {row._count.subjects}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={disabled} onClick={()=>setEditor({type:'form',item:row})}>{c.edit}</Button>
              {kind==='specializations' && <Button size="sm" variant="outline" disabled={disabled} onClick={()=>setEditor({type:'links',item:row})}>{c.manage}</Button>}
              <Button size="sm" variant="destructive" disabled={disabled} onClick={()=>{
                if(window.confirm(c.confirmDelete+'\n'+row.name+'\n'+c.references)) void perform(async()=>{
                  const result=await adminCatalogApi.remove(kind,row.id)
                  if(!result.deleted || result.id!==row.id) throw new Error('Delete not confirmed')
                })
              }}>{c.remove}</Button>
            </div>
          </li>)}</ul>}
      </div>}
  </section>
}

function CatalogForm({kind,item,fields,c,disabled,onCancel,onSave}:{
  kind:CatalogKind;item?:CatalogItem;fields:CatalogItem[];c:CatalogCopy;disabled:boolean;
  onCancel:()=>void;onSave:(input:CatalogInput)=>void
}) {
  const [name,setName]=useState(item?.name??'')
  const [nameAr,setNameAr]=useState(item?.nameAr??'')
  const [nameEn,setNameEn]=useState(item?.nameEn??'')
  const [slug,setSlug]=useState(item?.slug??'')
  const [extra,setExtra]=useState((kind==='universities'?item?.wilaya:item?.description)??'')
  const [fieldId,setFieldId]=useState(item?.field?.id??'')
  const [error,setError]=useState('')
  const extraLimit=kind==='universities'?100:2000
  function submit(e:FormEvent) {
    e.preventDefault()
    if(disabled)return
    if(name.trim().length<2||name.trim().length>150||nameAr.trim().length>150||nameEn.trim().length>150||
      slug.trim().length<2||slug.trim().length>100||!slugPattern.test(slug.trim())||extra.trim().length>extraLimit||
      (kind==='specializations'&&!item&&!fields.some(f=>f.id===fieldId))) {setError(c.invalid);return}
    const input:CatalogInput={name:name.trim(),nameAr:nameAr.trim()||null,nameEn:nameEn.trim()||null,slug:slug.trim()}
    if(kind==='universities')input.wilaya=extra.trim()||null
    else input.description=extra.trim()||null
    if(kind==='specializations'&&!item)input.fieldId=fieldId
    setError('');onSave(input)
  }
  return <form onSubmit={submit} className="space-y-4 rounded-xl border bg-card p-5">
    <h2 className="font-semibold">{item?c.edit:c.create} — {c[kind]}</h2>
    <fieldset disabled={disabled} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1"><Label htmlFor="catalog-name">{c.name}</Label><Input id="catalog-name" required minLength={2} maxLength={150} value={name} onChange={e=>setName(e.target.value)}/></div>
      <div className="space-y-1"><Label htmlFor="catalog-slug">{c.slug}</Label><Input id="catalog-slug" dir="ltr" required minLength={2} maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={e=>setSlug(e.target.value)}/></div>
      <div className="space-y-1"><Label htmlFor="catalog-ar">{c.nameAr} ({c.optional})</Label><Input id="catalog-ar" dir="rtl" maxLength={150} value={nameAr} onChange={e=>setNameAr(e.target.value)}/></div>
      <div className="space-y-1"><Label htmlFor="catalog-en">{c.nameEn} ({c.optional})</Label><Input id="catalog-en" dir="ltr" maxLength={150} value={nameEn} onChange={e=>setNameEn(e.target.value)}/></div>
      {kind==='specializations'&&<div className="space-y-1 sm:col-span-2"><Label htmlFor="catalog-field">{c.field}</Label>
        {item?<p className="text-sm">{item.field?.name} — {c.immutable}</p>:<select id="catalog-field" required className={selectClass} value={fieldId} onChange={e=>setFieldId(e.target.value)}><option value="">{c.select}</option>{fields.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select>}
      </div>}
      <div className="space-y-1 sm:col-span-2"><Label htmlFor="catalog-extra">{kind==='universities'?c.wilaya:c.description} ({c.optional})</Label>
        {kind==='universities'?<Input id="catalog-extra" value={extra} maxLength={extraLimit} onChange={e=>setExtra(e.target.value)}/>:
          <textarea id="catalog-extra" className="min-h-20 w-full rounded-md border bg-background p-3 text-sm" value={extra} maxLength={extraLimit} onChange={e=>setExtra(e.target.value)}/>}
      </div>
    </fieldset>
    {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
    <div className="flex gap-2"><Button type="submit" disabled={disabled}>{c.save}</Button><Button type="button" variant="outline" disabled={disabled} onClick={onCancel}>{c.cancel}</Button></div>
  </form>
}
function RelationEditor({item,subjects,subjectReady,c,adminId,disabled,onCancel,onSave}:{
  item:CatalogItem;subjects:CatalogItem[];subjectReady:boolean;c:CatalogCopy;adminId:string|null;disabled:boolean;
  onCancel:()=>void;onSave:(ids:string[],initial:string[])=>void
}) {
  const query=useQuery({queryKey:['admin',adminId,'catalog','links',item.id],queryFn:({signal})=>adminCatalogApi.subjects(item.id,signal),enabled:!!adminId,staleTime:0,gcTime:0,retry:false,refetchOnMount:'always'})
  return <section className="space-y-3 rounded-xl border bg-card p-5">
    <h2 className="font-semibold">{c.manage} — {item.name}</h2><p className="text-sm text-muted-foreground">{c.relationHint}</p>
    {query.isFetching&& !query.data?<Skeleton className="h-24"/>:query.isError||!query.data||!subjectReady?<p role="alert">{c.error}</p>:
      <RelationSelection initial={query.data.map(s=>s.id)} subjects={subjects} c={c} disabled={disabled||query.isFetching} onSave={onSave}/>}
    <Button variant="outline" disabled={disabled} onClick={onCancel}>{c.cancel}</Button>
  </section>
}
function RelationSelection({initial,subjects,c,disabled,onSave}:{
  initial:string[];subjects:CatalogItem[];c:CatalogCopy;disabled:boolean;onSave:(ids:string[],initial:string[])=>void
}) {
  const [original]=useState(initial)
  const [ids,setIds]=useState(initial)
  const [search,setSearch]=useState('')
  const conflict=!sameIds(initial,original)
  const missing=ids.some(id=>!subjects.some(s=>s.id===id))
  return <div className="space-y-3">
    <Input aria-label={c.search} placeholder={c.search} value={search} onChange={e=>setSearch(e.target.value)}/>
    <p className="text-sm">{c.linked}: {ids.length}/100</p>
    <fieldset disabled={disabled||conflict} className="grid max-h-72 gap-2 overflow-y-auto rounded-lg border p-3 sm:grid-cols-2">
      {subjects.filter(s=>matches(s,search)).map(s=><label key={s.id} className="flex gap-2 text-sm"><input type="checkbox" checked={ids.includes(s.id)}
        disabled={ids.length>=100&&!ids.includes(s.id)} onChange={()=>setIds(old=>old.includes(s.id)?old.filter(id=>id!==s.id):[...old,s.id])}/><span>{s.name}</span></label>)}
      {!subjects.length&&<p className="text-sm">{c.nothing}</p>}
    </fieldset>
    {(conflict||missing)&&<p role="alert" className="text-sm text-red-600">{c.changed}</p>}
    <Button disabled={disabled||conflict||missing||ids.length>100||sameIds(ids,original)} onClick={()=>{if(window.confirm(c.confirmLinks))onSave(ids,original)}}>{c.save}</Button>
  </div>
}
