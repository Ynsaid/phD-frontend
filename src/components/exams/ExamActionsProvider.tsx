import { useMemo, useState, type ReactNode } from 'react'
import type { ExamPaper } from '@/data/types'
import { ExamActionsContext, type ExamActions } from './exam-actions-context'
import PreviewDialog from './PreviewDialog'
import ReportDialog from './ReportDialog'

/** Hosts a single preview dialog and report dialog for the whole app. */
export function ExamActionsProvider({ children }: { children: ReactNode }) {
  const [previewExam, setPreviewExam] = useState<ExamPaper | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [reportExam, setReportExam] = useState<ExamPaper | null>(null)
  const [reportOpen, setReportOpen] = useState(false)

  const value = useMemo<ExamActions>(
    () => ({
      preview: (exam) => {
        setPreviewExam(exam)
        setPreviewOpen(true)
      },
      report: (exam) => {
        setPreviewOpen(false)
        setReportExam(exam)
        setReportOpen(true)
      },
    }),
    [],
  )

  return (
    <ExamActionsContext.Provider value={value}>
      {children}
      {previewExam && <PreviewDialog exam={previewExam} open={previewOpen} onOpenChange={setPreviewOpen} />}
      {reportExam && <ReportDialog exam={reportExam} open={reportOpen} onOpenChange={setReportOpen} />}
    </ExamActionsContext.Provider>
  )
}
