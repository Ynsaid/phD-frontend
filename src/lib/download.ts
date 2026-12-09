import type { CatalogIndex } from '@/data/selectors'
import type { ExamPaper, FileKind } from '@/data/types'
import { slugify } from './utils'

export function triggerDownload(url: string, filename: string) {
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
}

export function examFileName(exam: ExamPaper, kind: FileKind, index: CatalogIndex): string {
  const university = index.uniById.get(exam.universityId)
  const subject = index.subjectById.get(exam.subjectId)
  const parts = [university?.slug ?? 'university', String(exam.year), subject?.slug ?? 'exam', kind === 'solution' ? 'solution' : null, exam.isSample ? 'sample' : null]
  return `${slugify(parts.filter(Boolean).join('-'))}.pdf`
}
