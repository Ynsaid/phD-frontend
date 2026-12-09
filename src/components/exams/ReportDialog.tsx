import { useEffect, useId, useState, type FormEvent } from 'react'
import { CircleCheck, LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { useCatalog } from '@/data/CatalogProvider'
import type { ExamPaper, ReportReason } from '@/data/types'

export const REPORT_REASONS: ReportReason[] = ['broken-file', 'missing-pages', 'wrong-metadata', 'wrong-subject', 'copyright', 'other']

interface Props {
  exam: ExamPaper
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function ReportDialog({ exam, open, onOpenChange }: Props) {
  const { t } = useTranslation()
  const { createReport } = useCatalog()
  const id = useId()
  const [reason, setReason] = useState<ReportReason | ''>('')
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<{ reason?: string; message?: string; email?: string }>({})
  const [phase, setPhase] = useState<'form' | 'submitting' | 'done'>('form')

  useEffect(() => {
    if (!open) return
    setReason('')
    setMessage('')
    setEmail('')
    setErrors({})
    setPhase('form')
  }, [open, exam.id])

  async function submit(event: FormEvent) {
    event.preventDefault()
    const next: typeof errors = {}
    if (!reason) next.reason = t('report.errors.reason')
    if (reason === 'other' && message.trim().length < 10) next.message = t('report.errors.message')
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) next.email = t('report.errors.email')
    setErrors(next)
    if (Object.keys(next).length || !reason) return
    setPhase('submitting')
    try {
      await createReport({
        id: `report-${Date.now().toString(36)}`,
        examId: exam.id,
        reason,
        message: message.trim(),
        email: email.trim(),
        status: 'open',
        createdAt: new Date().toISOString(),
      })
      setPhase('done')
    } catch {
      setPhase('form')
      toast.error(t('report.failed.title'), { description: t('report.failed.body') })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {phase === 'done' ? (
          <div className="flex flex-col items-center py-4 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-success-soft text-success">
              <CircleCheck className="size-6" aria-hidden />
            </span>
            <DialogTitle className="mt-4">{t('report.success.title')}</DialogTitle>
            <DialogDescription className="mt-2 max-w-sm">{t('report.success.body')}</DialogDescription>
            <Button className="mt-6 min-w-32" onClick={() => onOpenChange(false)}>
              {t('common.done')}
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="grid gap-5">
            <DialogHeader>
              <DialogTitle>{t('report.title')}</DialogTitle>
              <DialogDescription>{t('report.description')}</DialogDescription>
            </DialogHeader>
            <p className="rounded-lg border bg-muted/50 px-3 py-2 text-sm" dir="auto" lang={exam.language}>
              {exam.title}
            </p>
            <fieldset>
              <legend className="mb-2.5 text-sm font-medium">{t('report.reasonLabel')}</legend>
              <RadioGroup
                value={reason}
                onValueChange={(v) => setReason(v as ReportReason)}
                aria-invalid={!!errors.reason}
                aria-describedby={errors.reason ? `${id}-reason-error` : undefined}
                className="grid gap-2 sm:grid-cols-2"
              >
                {REPORT_REASONS.map((r) => (
                  <Label
                    key={r}
                    htmlFor={`${id}-${r}`}
                    className="min-h-11 cursor-pointer rounded-lg border px-3 py-2.5 font-normal leading-snug transition-colors hover:bg-accent has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-brand-soft/60"
                  >
                    <RadioGroupItem id={`${id}-${r}`} value={r} />
                    {t(`report.reasons.${r}`)}
                  </Label>
                ))}
              </RadioGroup>
              {errors.reason && (
                <p id={`${id}-reason-error`} className="mt-2 text-sm text-danger">
                  {errors.reason}
                </p>
              )}
            </fieldset>
            <div className="grid gap-2">
              <Label htmlFor={`${id}-message`}>
                {t('report.messageLabel')}
                {reason !== 'other' && <span className="font-normal text-muted-foreground">{t('common.optional')}</span>}
              </Label>
              <Textarea
                id={`${id}-message`}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t('report.messagePlaceholder')}
                aria-invalid={!!errors.message}
                aria-describedby={errors.message ? `${id}-message-error` : undefined}
                maxLength={1000}
              />
              {errors.message && (
                <p id={`${id}-message-error`} className="text-sm text-danger">
                  {errors.message}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`${id}-email`}>
                {t('report.emailLabel')}
                <span className="font-normal text-muted-foreground">{t('common.optional')}</span>
              </Label>
              <Input
                id={`${id}-email`}
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!errors.email}
                aria-describedby={`${id}-email-hint`}
              />
              <p id={`${id}-email-hint`} className={errors.email ? 'text-sm text-danger' : 'text-xs text-muted-foreground'}>
                {errors.email ?? t('report.emailHint')}
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={phase === 'submitting'}>
                {phase === 'submitting' && <LoaderCircle className="animate-spin" />}
                {t('report.submit')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
