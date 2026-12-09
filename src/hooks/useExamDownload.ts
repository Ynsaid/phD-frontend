import { useState } from 'react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { useCatalog } from '@/data/CatalogProvider'
import { FileAccessError } from '@/data/repository'
import type { ExamPaper, FileKind } from '@/data/types'
import { examFileName, triggerDownload } from '@/lib/download'
import { useExamActions } from '@/components/exams/exam-actions-context'

export function useExamDownload() {
  const { repository, index, recordDownload } = useCatalog()
  const { report } = useExamActions()
  const { t } = useTranslation()
  const [pending, setPending] = useState<string | null>(null)

  async function download(exam: ExamPaper, kind: FileKind = 'paper') {
    if (!navigator.onLine) {
      toast.error(t('download.offline.title'), { description: t('download.offline.body') })
      return
    }
    const key = `${exam.id}:${kind}`
    setPending(key)
    try {
      const url = await repository.getFileUrl(exam, kind)
      const filename = examFileName(exam, kind, index)
      triggerDownload(url, filename)
      recordDownload(exam.id, kind)
      toast.success(kind === 'solution' ? t('download.successSolution') : t('download.success'), { description: filename })
    } catch (error) {
      const reason = error instanceof FileAccessError ? error.reason : 'failed'
      toast.error(t(`download.${reason}.title`), {
        description: t(`download.${reason}.body`),
        action:
          reason === 'unavailable'
            ? { label: t('report.action'), onClick: () => report(exam) }
            : { label: t('common.retry'), onClick: () => void download(exam, kind) },
      })
    } finally {
      setPending(null)
    }
  }

  return {
    download,
    isPending: (exam: ExamPaper, kind: FileKind = 'paper') => pending === `${exam.id}:${kind}`,
  }
}
