import { createContext, useContext } from 'react'
import type { ExamPaper } from '@/data/types'

export interface ExamActions {
  preview: (exam: ExamPaper) => void
  report: (exam: ExamPaper) => void
}

export const ExamActionsContext = createContext<ExamActions | null>(null)

export function useExamActions(): ExamActions {
  const ctx = useContext(ExamActionsContext)
  if (!ctx) throw new Error('useExamActions must be used within ExamActionsProvider')
  return ctx
}
