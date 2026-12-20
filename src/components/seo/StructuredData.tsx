import type { ApiExam } from '@/api/types'
import { buildExamResource, buildWebsite } from '@/lib/structured-data'
import { useIndexableCanonical, useStructuredData } from '@/hooks/useStructuredData'

export function WebsiteStructuredData() {
  const canonical = useIndexableCanonical()
  useStructuredData('website', buildWebsite(canonical))
  return null
}

// Mount only inside the loaded, successful public exam branch.
export function ExamStructuredData({ exam, subjectName }: { exam: ApiExam; subjectName: string }) {
  const canonical = useIndexableCanonical()
  useStructuredData('exam', buildExamResource(canonical, exam, subjectName))
  return null
}
