import { useEffect, useRef, useState, type RefObject } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLang } from '@/hooks/useLocale'
import { useAdminAuth } from '@/admin/AdminAuth'
import { documentError, useDocumentCopy } from '@/admin/documents-copy'
import { adminDocumentsApi } from '@/api/admin-documents.api'
import { Button } from '@/components/ui/button'
import { initialResults, publishSnapshot, scanDrafts, type PublishResult } from './bulk-publish-core'

const labels = {
  en: {
    button: 'Publish all drafts', scanning: 'Checking all draft pages…', working: 'Publishing drafts…',
    stop: 'Stop after current request', noDrafts: 'No drafts available to publish.',
    confirm: (eligible: number, missing: number) => `Publish ${eligible} draft(s) to the public website? This includes every page and ignores the current filter. ${missing} draft(s) without an exam PDF will be skipped.`,
    scanError: 'Could not read a complete draft list. Refresh and try again. No drafts were published by this attempt.',
    done: 'Bulk publication result', cancelled: 'Publication cancelled.', progress: 'Progress',
    published: 'Published', alreadyPublished: 'Publication confirmed', missingPdf: 'Missing exam PDF',
    failed: 'Failed', uncertain: 'Uncertain — refresh before retrying', notAttempted: 'Not attempted',
    details: 'Documents requiring attention', note: 'Do not close this page until publishing finishes.',
  },
  fr: {
    button: 'Publier tous les brouillons', scanning: 'Vérification de tous les brouillons…', working: 'Publication des brouillons…',
    stop: 'Arrêter après la requête en cours', noDrafts: 'Aucun brouillon à publier.',
    confirm: (eligible: number, missing: number) => `Publier ${eligible} brouillon(s) sur le site public ? Toutes les pages sont incluses, sans tenir compte du filtre actuel. ${missing} brouillon(s) sans PDF seront ignorés.`,
    scanError: 'Impossible de lire la liste complète. Actualisez et réessayez. Aucun brouillon n’a été publié par cette tentative.',
    done: 'Résultat de la publication groupée', cancelled: 'Publication annulée.', progress: 'Progression',
    published: 'Publiés', alreadyPublished: 'Publication confirmée', missingPdf: 'PDF du sujet manquant',
    failed: 'Échec', uncertain: 'Incertain — actualiser avant de réessayer', notAttempted: 'Non traités',
    details: 'Documents à vérifier', note: 'Ne fermez pas cette page avant la fin de la publication.',
  },
  ar: {
    button: 'نشر جميع المسودات', scanning: 'جاري فحص جميع المسودات…', working: 'جاري نشر المسودات…',
    stop: 'إيقاف بعد الطلب الحالي', noDrafts: 'لا توجد مسودات جاهزة للنشر.',
    confirm: (eligible: number, missing: number) => `هل تريد نشر ${eligible} مسودة في الموقع الرسمي؟ يشمل ذلك جميع الصفحات بغض النظر عن الفلتر الحالي. ستُتجاوز ${missing} مسودة لا تحتوي على ملف الموضوع PDF.`,
    scanError: 'تعذر جلب قائمة المسودات كاملة. حدّث الصفحة ثم حاول مجدداً. لم تُنشر مسودات في هذه المحاولة.',
    done: 'نتيجة النشر الجماعي', cancelled: 'تم إلغاء النشر.', progress: 'التقدم',
    published: 'تم النشر', alreadyPublished: 'تم تأكيد النشر', missingPdf: 'ملف الموضوع مفقود',
    failed: 'فشل', uncertain: 'غير مؤكد — حدّث قبل إعادة المحاولة', notAttempted: 'لم تُحاول',
    details: 'مواضيع تحتاج إلى متابعة', note: 'لا تغلق هذه الصفحة حتى ينتهي النشر.',
  },
}
type Phase = 'idle' | 'scanning' | 'publishing' | 'done' | 'cancelled' | 'error'

export function useBulkPublishDrafts(options: {
  lock: RefObject<boolean>
  blocked: boolean
  onStart: () => void
  onFinish: () => void
}) {
  const { admin, status, pending } = useAdminAuth()
  const cache = useQueryClient()
  const text = labels[useLang()]
  const [phase, setPhase] = useState<Phase>('idle')
  const [results, setResults] = useState<PublishResult[]>([])
  const [total, setTotal] = useState(0)
  const current = useRef<AbortController | null>(null)
  const owner = useRef<string | null>(null)
  const mounted = useRef(true)
  const isBusy = phase === 'scanning' || phase === 'publishing'
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      current.current?.abort()
    }
  }, [])
  useEffect(() => {
    if (!admin || admin.id !== owner.current || status !== 'authenticated' || pending === 'signingOut') current.current?.abort()
  }, [admin?.id, status, pending])

  async function run() {
    if (options.lock.current || options.blocked || !admin || status !== 'authenticated' || pending) return
    options.lock.current = true
    const controller = new AbortController()
    current.current = controller
    owner.current = admin.id
    const canUpdate = () => mounted.current && current.current === controller
    let startedWrites = false
    let finishPhase: Phase = 'cancelled'
    try {
      options.onStart()
      setResults([])
      setTotal(0)
      setPhase('scanning')
      const snapshot = await scanDrafts(adminDocumentsApi, controller.signal)
      if (controller.signal.aborted || !canUpdate()) return
      const count = snapshot.eligible.length
      setTotal(count + snapshot.missing.length)
      setResults(initialResults(snapshot))
      if (!count) {
        finishPhase = 'done'
        return
      }
      if (!window.confirm(text.confirm(count, snapshot.missing.length))) {
        finishPhase = 'cancelled'
        return
      }
      if (controller.signal.aborted) return
      startedWrites = true
      setPhase('publishing')
      const final = await publishSnapshot(adminDocumentsApi, snapshot, controller.signal,
        next => { if (canUpdate()) setResults(next) })
      if (canUpdate()) {
        setResults(final)
        finishPhase = 'done'
      }
    } catch {
      finishPhase = controller.signal.aborted ? 'cancelled' : startedWrites ? 'done' : 'error'
    } finally {
      if (startedWrites) {
        // Refresh once, not after every document. Include uncertain responses.
        await Promise.allSettled([
          cache.invalidateQueries({ queryKey: ['admin', admin.id] }),
          cache.invalidateQueries({ queryKey: ['exams'] }),
          cache.invalidateQueries({ queryKey: ['catalog'] }),
        ])
        if (canUpdate()) options.onFinish()
      }
      if (current.current === controller) {
        current.current = null
        owner.current = null
        options.lock.current = false
        if (mounted.current) setPhase(finishPhase)
      }
    }
  }

  return { text, phase, results, total, isBusy, run, stop: () => current.current?.abort() }
}
export type BulkPublishState = ReturnType<typeof useBulkPublishDrafts>

export function BulkPublishPanel({ bulk }: { bulk: BulkPublishState }) {
  const c = useDocumentCopy()
  const { phase, text, results, total } = bulk
  if (phase === 'idle') return null
  if (phase === 'cancelled') return <p role="status" className="rounded-lg border p-3 text-sm">{text.cancelled}</p>
  if (phase === 'error') return <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm">{text.scanError}</p>
  const finished = results.length
  const interesting = results.filter(r => !['published', 'alreadyPublished'].includes(r.outcome))
  return <section className="space-y-3 rounded-xl border bg-card p-4" aria-label={text.done}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p role="status" aria-live="polite" className="font-medium text-sm">
        {phase === 'scanning' ? text.scanning : phase === 'publishing' ? text.working : total === 0 ? text.noDrafts : text.done}
        {total > 0 ? ` · ${finished}/${total}` : ''}
      </p>
      {bulk.isBusy && <Button size="sm" variant="outline" onClick={bulk.stop}>{text.stop}</Button>}
    </div>
    {bulk.isBusy && <p className="text-xs text-muted-foreground">{text.note}</p>}
    {total > 0 && <>
      <progress aria-label={text.progress} max={total} value={finished} className="h-2 w-full accent-primary" />
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
        {(['published', 'alreadyPublished', 'missingPdf', 'failed', 'uncertain', 'notAttempted'] as const).map(outcome =>
          <span key={outcome}>{text[outcome]}: <strong className="text-foreground">{results.filter(r => r.outcome === outcome).length}</strong></span>
        )}
      </div>
      {phase === 'done' && interesting.length > 0 && <details className="rounded-lg border p-3 text-sm">
        <summary className="cursor-pointer font-medium">{text.details} ({interesting.length})</summary>
        <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto">
          {interesting.map(r => <li key={r.id} className="border-b pb-2 last:border-0">
            <p className="break-words font-medium">{r.title}</p>
            <p className="text-xs text-muted-foreground">{text[r.outcome]}{r.error ? ' — ' + documentError(r.error, c) : ''}</p>
          </li>)}
        </ul>
      </details>}
    </>}
  </section>
}
