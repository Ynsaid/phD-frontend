import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  /** When set, deletion is blocked and this explains why. */
  blockedReason?: string | null
  confirmLabel?: string
  onConfirm: () => void
}

/** Confirmation for destructive actions; doubles as an explanation when deletion is not allowed. */
export default function ConfirmDelete({ open, onOpenChange, title, description, blockedReason, confirmLabel, onConfirm }: Props) {
  const { t } = useTranslation()
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{blockedReason ? t('admin.delete.blockedTitle') : title}</AlertDialogTitle>
          <AlertDialogDescription>{blockedReason ?? description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{blockedReason ? t('common.close') : t('common.cancel')}</AlertDialogCancel>
          {!blockedReason && <AlertDialogAction onClick={onConfirm}>{confirmLabel ?? t('common.delete')}</AlertDialogAction>}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
