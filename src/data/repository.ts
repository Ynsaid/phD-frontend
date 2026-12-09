/**
 * Data access boundary for the catalog.
 *
 * The UI only talks to `CatalogRepository`. The prototype ships `MockCatalogRepository`
 * (sample data persisted to localStorage). A production implementation is expected to:
 *  - read/write metadata in Supabase PostgreSQL (tables: fields, specializations, subjects,
 *    universities, academic_years, exams, reports, download_events) protected by Row Level Security;
 *  - authenticate administrators with Supabase Auth and enforce roles in RLS policies and
 *    server functions — hiding admin UI is never the security boundary;
 *  - store PDFs in Cloudflare R2 and return short-lived signed URLs from a server function
 *    (`getFileUrl`), so no storage secret ever reaches the browser and no binary is stored in Postgres.
 */
import { createPlaceholderPdf } from '@/lib/placeholder-pdf'
import { readStorage, removeStorage, writeStorage } from '@/lib/storage'
import { formatAcademicYear } from '@/lib/format'
import { createSampleCatalog } from './mock'
import type { CatalogData, EntityKind, EntityMap, ExamPaper, FileKind, IssueReport } from './types'

export type FileErrorReason = 'offline' | 'unavailable' | 'failed'

export class FileAccessError extends Error {
  constructor(public reason: FileErrorReason) {
    super(`File access failed: ${reason}`)
  }
}

export class CatalogLoadError extends Error {}

export interface UploadFiles {
  paper?: File | null
  solution?: File | null
}

export interface CatalogRepository {
  loadCatalog(): Promise<CatalogData>
  saveExam(exam: ExamPaper, files?: UploadFiles): Promise<ExamPaper>
  deleteExam(id: string): Promise<void>
  saveEntity<K extends EntityKind>(kind: K, entity: EntityMap[K]): Promise<void>
  deleteEntity(kind: EntityKind, id: string): Promise<void>
  saveAcademicYears(years: number[]): Promise<void>
  createReport(report: IssueReport): Promise<void>
  updateReport(report: IssueReport): Promise<void>
  deleteReport(id: string): Promise<void>
  recordDownload(examId: string, kind: FileKind): Promise<void>
  getDownloadStats(): Record<string, number>
  /** Returns a URL the browser can open or download. In production: a short-lived signed R2 URL. */
  getFileUrl(exam: ExamPaper, kind: FileKind): Promise<string>
  resetToSample(): Promise<CatalogData>
}

const CATALOG_KEY = 'catalog:v1'
const DOWNLOADS_KEY = 'downloads:v1'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

class MockCatalogRepository implements CatalogRepository {
  private data: CatalogData | null = null
  /** Files uploaded through the admin form live only in memory for this session. */
  private sessionFiles = new Map<string, File>()
  private urls = new Map<string, string>()

  private get snapshot(): CatalogData {
    if (!this.data) this.data = readStorage<CatalogData | null>(CATALOG_KEY, null) ?? createSampleCatalog()
    return this.data
  }

  private persist() {
    writeStorage(CATALOG_KEY, this.data)
  }

  async loadCatalog() {
    await wait(450)
    if (!navigator.onLine) throw new CatalogLoadError('offline')
    return structuredClone(this.snapshot)
  }

  async saveExam(exam: ExamPaper, files?: UploadFiles) {
    await wait(200)
    const exams = this.snapshot.exams
    const index = exams.findIndex((e) => e.id === exam.id)
    if (index === -1) exams.unshift(exam)
    else exams[index] = exam
    for (const kind of ['paper', 'solution'] as const) {
      const file = files?.[kind]
      if (file) {
        const key = `${exam.id}:${kind}`
        this.sessionFiles.set(key, file)
        const old = this.urls.get(key)
        if (old) URL.revokeObjectURL(old)
        this.urls.delete(key)
      }
    }
    this.persist()
    return exam
  }

  async deleteExam(id: string) {
    await wait(150)
    this.snapshot.exams = this.snapshot.exams.filter((e) => e.id !== id)
    this.snapshot.reports = this.snapshot.reports.filter((r) => r.examId !== id)
    this.persist()
  }

  async saveEntity<K extends EntityKind>(kind: K, entity: EntityMap[K]) {
    await wait(150)
    const list = this.snapshot[kind] as EntityMap[K][]
    const index = list.findIndex((item) => item.id === entity.id)
    if (index === -1) list.push(entity)
    else list[index] = entity
    this.persist()
  }

  async deleteEntity(kind: EntityKind, id: string) {
    await wait(150)
    const list = this.snapshot[kind] as Array<{ id: string }>
    ;(this.snapshot as unknown as Record<EntityKind, Array<{ id: string }>>)[kind] = list.filter((item) => item.id !== id)
    this.persist()
  }

  async saveAcademicYears(years: number[]) {
    await wait(100)
    this.snapshot.academicYears = years
    this.persist()
  }

  async createReport(report: IssueReport) {
    await wait(500)
    if (!navigator.onLine) throw new FileAccessError('offline')
    this.snapshot.reports.unshift(report)
    this.persist()
  }

  async updateReport(report: IssueReport) {
    await wait(100)
    this.snapshot.reports = this.snapshot.reports.map((r) => (r.id === report.id ? report : r))
    this.persist()
  }

  async deleteReport(id: string) {
    await wait(100)
    this.snapshot.reports = this.snapshot.reports.filter((r) => r.id !== id)
    this.persist()
  }

  async recordDownload(examId: string) {
    const stats = this.getDownloadStats()
    stats[examId] = (stats[examId] ?? 0) + 1
    writeStorage(DOWNLOADS_KEY, stats)
  }

  getDownloadStats(): Record<string, number> {
    return readStorage<Record<string, number>>(DOWNLOADS_KEY, {})
  }

  async getFileUrl(exam: ExamPaper, kind: FileKind) {
    await wait(300)
    if (!navigator.onLine) throw new FileAccessError('offline')
    if (kind === 'paper' && !exam.fileAvailable) throw new FileAccessError('unavailable')
    if (kind === 'solution' && !exam.hasSolution) throw new FileAccessError('unavailable')

    const key = `${exam.id}:${kind}`
    const cached = this.urls.get(key)
    if (cached) return cached

    const uploaded = this.sessionFiles.get(key)
    let blob: Blob
    if (uploaded) {
      blob = uploaded
    } else {
      const subject = this.snapshot.subjects.find((s) => s.id === exam.subjectId)
      const university = this.snapshot.universities.find((u) => u.id === exam.universityId)
      blob = createPlaceholderPdf({
        title: exam.title,
        kind,
        pages: kind === 'solution' ? 2 : (exam.pages ?? 3),
        details: [
          ['Subject', subject ? `${subject.name.en} / ${subject.name.fr}` : '-'],
          ['University', university?.name.fr ?? '-'],
          ['Academic year', formatAcademicYear(exam.year)],
          ['Record ID', exam.id],
          ['Status', exam.isSample ? 'Sample record (mock data)' : 'File not uploaded in this session'],
        ],
      })
    }
    const url = URL.createObjectURL(blob)
    this.urls.set(key, url)
    return url
  }

  async resetToSample() {
    await wait(200)
    removeStorage(CATALOG_KEY)
    removeStorage(DOWNLOADS_KEY)
    this.data = createSampleCatalog()
    this.persist()
    return structuredClone(this.data)
  }
}

export const catalogRepository: CatalogRepository = new MockCatalogRepository()
