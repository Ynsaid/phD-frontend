export type Lang = 'en' | 'fr' | 'ar'
export type Localized = Record<Lang, string>

export type SpecializationIcon = 'brain' | 'shield' | 'code' | 'chart' | 'layers' | 'network' | 'cpu' | 'database' | 'sigma' | 'book'

export interface AcademicField {
  id: string
  slug: string
  name: Localized
  description: Localized
}

export interface Specialization {
  id: string
  slug: string
  fieldId: string
  name: Localized
  description: Localized
  icon: SpecializationIcon
}

export interface Subject {
  id: string
  slug: string
  specializationId: string
  name: Localized
  /** Extra search terms such as abbreviations ("ML", "SGBD"). */
  aliases: string[]
}

export interface University {
  id: string
  slug: string
  shortName: Localized
  name: Localized
  city: Localized
}

export type DocumentLanguage = 'fr' | 'en' | 'ar'

export interface ExamPaper {
  id: string
  /** Original title, never translated. */
  title: string
  /** Language of the original document. */
  language: DocumentLanguage
  subjectId: string
  universityId: string
  /** First calendar year of the academic year (2023 → 2023–2024). */
  year: number
  description: string
  pages: number | null
  fileSize: number
  hasSolution: boolean
  /** False when the record exists but the PDF has not been uploaded or is withdrawn. */
  fileAvailable: boolean
  published: boolean
  /** Null until real download statistics exist. */
  downloadCount: number | null
  addedAt: string
  updatedAt: string
  /** True for prototype records; their files are generated placeholders. */
  isSample: boolean
  /** Object-storage keys (Cloudflare R2 in production). PDFs are never stored in the database. */
  paperKey: string | null
  solutionKey: string | null
}

export type ReportReason = 'broken-file' | 'wrong-metadata' | 'wrong-subject' | 'missing-pages' | 'copyright' | 'other'
export type ReportStatus = 'open' | 'resolved'

export interface IssueReport {
  id: string
  examId: string
  reason: ReportReason
  message: string
  email: string
  status: ReportStatus
  createdAt: string
}

export interface CatalogData {
  fields: AcademicField[]
  specializations: Specialization[]
  subjects: Subject[]
  universities: University[]
  academicYears: number[]
  exams: ExamPaper[]
  reports: IssueReport[]
}

export type EntityKind = 'fields' | 'specializations' | 'subjects' | 'universities'

export interface EntityMap {
  fields: AcademicField
  specializations: Specialization
  subjects: Subject
  universities: University
}

export type FileKind = 'paper' | 'solution'
