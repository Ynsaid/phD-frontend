import type { ApiExam } from '../api/types'
export function examDisplay(exam: ApiExam, lang?: string): {
  title: string
  badge: string
  description: string
  fullTitle: string
}
