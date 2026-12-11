import { useRef, useState, type FormEvent } from 'react'
import { Flag, LoaderCircle, CircleCheck } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { reportReasons, reportsApi, type ReportReason } from '@/api/reports.api'
import { reportError, useReportsCopy } from '@/admin/reports-copy'

export default function ApiReportDialog({examId}: {examId:string}) {
  const c = useReportsCopy()
  const cache = useQueryClient()
  const [open,setOpen] = useState(false)
  const [reason,setReason] = useState<ReportReason | ''>('')
  const [message,setMessage] = useState('')
  const [busy,setBusy] = useState(false)
  const [sent,setSent] = useState(false)
  const [error,setError] = useState('')
  const lock = useRef(false)

  function changeOpen(next:boolean) {
    if (lock.current) return
    setOpen(next)
    if (!next) { setReason(''); setMessage(''); setError(''); setSent(false) }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (lock.current || sent) return
    const text = message.trim()
    if (!reason || (reason === 'OTHER' && !text)) { setError(c.required); return }
    if (text.length > 1000) { setError(c.tooLong); return }
    lock.current = true; setBusy(true); setError('')
    try {
      await reportsApi.create({examId,reason,...(text ? {message:text} : {})})
      setSent(true)
      // Also refresh an admin count if the same browser happens to have an active admin session.
      void cache.invalidateQueries({predicate:q=>q.queryKey[0]==='admin' && q.queryKey[2]==='reports'})
    } catch (err) { setError(reportError(err,c,true)) }
    finally { lock.current = false; setBusy(false) }
  }

  return <Dialog open={open} onOpenChange={changeOpen}>
    <DialogTrigger asChild><Button type="button" variant="outline" size="sm"><Flag className="size-4"/>{c.action}</Button></DialogTrigger>
    <DialogContent onEscapeKeyDown={e=>{if(lock.current)e.preventDefault()}} onInteractOutside={e=>{if(lock.current)e.preventDefault()}}>
      <DialogHeader><DialogTitle>{c.dialogTitle}</DialogTitle><DialogDescription>{c.dialogDescription}</DialogDescription></DialogHeader>
      {sent ? <div className="space-y-4">
        <p role="status" className="flex items-center gap-2 text-sm"><CircleCheck className="size-5 text-green-600"/>{c.sent}</p>
        <Button type="button" onClick={()=>changeOpen(false)}>{c.close}</Button>
      </div> : <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="report-reason">{c.reason}</Label>
          <select id="report-reason" required disabled={busy} value={reason} onChange={e=>setReason(e.target.value as ReportReason | '')} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
            <option value="">{c.choose}</option>{reportReasons.map(r=><option key={r} value={r}>{c[r]}</option>)}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="report-message">{c.message}{reason!=='OTHER'?' — '+c.optional:''}</Label>
          <textarea id="report-message" value={message} maxLength={1000} required={reason==='OTHER'} disabled={busy} onChange={e=>setMessage(e.target.value)}
            className="min-h-28 w-full rounded-md border bg-background p-3 text-sm"/>
          <p className="text-xs text-muted-foreground">{c.privateHint} · {message.length}/1000</p>
        </div>
        {error&&<p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy || !reason || (reason==='OTHER'&&!message.trim())}>{busy&&<LoaderCircle className="animate-spin"/>}{busy?c.sending:c.send}</Button>
          <Button type="button" variant="outline" disabled={busy} onClick={()=>changeOpen(false)}>{c.cancel}</Button>
        </div>
      </form>}
    </DialogContent>
  </Dialog>
}
