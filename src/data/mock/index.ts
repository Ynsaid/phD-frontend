import type { CatalogData, IssueReport } from '../types'
import { sampleAcademicYears, sampleFields, sampleSpecializations, sampleSubjects, sampleUniversities } from './sample-catalog'
import { createSampleExams } from './sample-exams'

export function createSampleCatalog(): CatalogData {
  const exams = createSampleExams(sampleSubjects, sampleUniversities, sampleAcademicYears)
  // A couple of drafts so the admin publish workflow has something to act on.
  exams.slice(-2).forEach((exam) => (exam.published = false))
  const reports: IssueReport[] = [
    {
      id: 'report-sample-1',
      examId: exams[3].id,
      reason: 'missing-pages',
      message: 'Sample report: the second exercise seems to be cut off at the bottom of page 2.',
      email: '',
      status: 'open',
      createdAt: '2025-06-12T09:24:00.000Z',
    },
    {
      id: 'report-sample-2',
      examId: exams[11].id,
      reason: 'wrong-metadata',
      message: 'Sample report: the academic year looks wrong, this paper is from the previous session.',
      email: 'student@example.com',
      status: 'resolved',
      createdAt: '2025-05-28T15:02:00.000Z',
    },
  ]
  return {
    fields: sampleFields,
    specializations: sampleSpecializations,
    subjects: sampleSubjects,
    universities: sampleUniversities,
    academicYears: sampleAcademicYears,
    exams,
    reports,
  }
}
