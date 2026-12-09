import { normalize, tokenize } from '@/lib/text'
import type { AcademicField, CatalogData, ExamPaper, Specialization, Subject, University } from './types'

export interface CatalogIndex {
  fieldById: Map<string, AcademicField>
  specById: Map<string, Specialization>
  specBySlug: Map<string, Specialization>
  subjectById: Map<string, Subject>
  uniById: Map<string, University>
  examById: Map<string, ExamPaper>
  /** Exams visible to students. */
  publishedExams: ExamPaper[]
  examsBySubject: Map<string, ExamPaper[]>
  examsBySpec: Map<string, ExamPaper[]>
  examsByUniversity: Map<string, ExamPaper[]>
  subjectsBySpec: Map<string, Subject[]>
  specsByField: Map<string, Specialization[]>
  /** Normalized multilingual text per exam, used for in-list search. */
  examHaystack: Map<string, string>
}

function push<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key)
  if (list) list.push(value)
  else map.set(key, [value])
}

export function buildIndex(data: CatalogData): CatalogIndex {
  const fieldById = new Map(data.fields.map((f) => [f.id, f]))
  const specById = new Map(data.specializations.map((s) => [s.id, s]))
  const specBySlug = new Map(data.specializations.map((s) => [s.slug, s]))
  const subjectById = new Map(data.subjects.map((s) => [s.id, s]))
  const uniById = new Map(data.universities.map((u) => [u.id, u]))
  const examById = new Map(data.exams.map((e) => [e.id, e]))
  const subjectsBySpec = new Map<string, Subject[]>()
  const specsByField = new Map<string, Specialization[]>()
  data.subjects.forEach((s) => push(subjectsBySpec, s.specializationId, s))
  data.specializations.forEach((s) => push(specsByField, s.fieldId, s))

  const publishedExams = data.exams.filter((e) => e.published && subjectById.has(e.subjectId) && uniById.has(e.universityId))
  const examsBySubject = new Map<string, ExamPaper[]>()
  const examsBySpec = new Map<string, ExamPaper[]>()
  const examsByUniversity = new Map<string, ExamPaper[]>()
  const examHaystack = new Map<string, string>()
  for (const exam of publishedExams) {
    const subject = subjectById.get(exam.subjectId)!
    const spec = specById.get(subject.specializationId)
    const uni = uniById.get(exam.universityId)!
    push(examsBySubject, subject.id, exam)
    if (spec) push(examsBySpec, spec.id, exam)
    push(examsByUniversity, uni.id, exam)
    examHaystack.set(
      exam.id,
      normalize(
        [
          exam.title,
          ...Object.values(subject.name),
          ...subject.aliases,
          ...(spec ? Object.values(spec.name) : []),
          ...Object.values(uni.shortName),
          ...Object.values(uni.name),
          ...Object.values(uni.city),
          `${exam.year} ${exam.year + 1}`,
        ].join(' | '),
      ),
    )
  }
  return {
    fieldById,
    specById,
    specBySlug,
    subjectById,
    uniById,
    examById,
    publishedExams,
    examsBySubject,
    examsBySpec,
    examsByUniversity,
    subjectsBySpec,
    specsByField,
    examHaystack,
  }
}

export function uniqueYears(exams: ExamPaper[]): number[] {
  return [...new Set(exams.map((e) => e.year))].sort((a, b) => b - a)
}

export function matchesQuery(haystack: string, query: string): boolean {
  const tokens = tokenize(query)
  return tokens.every((t) => haystack.includes(t))
}
