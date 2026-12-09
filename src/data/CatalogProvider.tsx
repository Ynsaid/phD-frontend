import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { buildIndex, type CatalogIndex } from './selectors'
import { catalogRepository, type CatalogRepository, type UploadFiles } from './repository'
import type { CatalogData, EntityKind, EntityMap, ExamPaper, FileKind, IssueReport, ReportStatus } from './types'

type Status = 'loading' | 'ready' | 'error'

interface CatalogContextValue {
  status: Status
  data: CatalogData
  index: CatalogIndex
  repository: CatalogRepository
  downloadStats: Record<string, number>
  retry: () => void
  recordDownload: (examId: string, kind: FileKind) => void
  saveExam: (exam: ExamPaper, files?: UploadFiles) => Promise<void>
  deleteExam: (id: string) => Promise<void>
  setExamPublished: (id: string, published: boolean) => Promise<void>
  saveEntity: <K extends EntityKind>(kind: K, entity: EntityMap[K]) => Promise<void>
  deleteEntity: (kind: EntityKind, id: string) => Promise<void>
  setAcademicYears: (years: number[]) => Promise<void>
  createReport: (report: IssueReport) => Promise<void>
  setReportStatus: (id: string, status: ReportStatus) => Promise<void>
  deleteReport: (id: string) => Promise<void>
  resetSampleData: () => Promise<void>
}

const EMPTY: CatalogData = { fields: [], specializations: [], subjects: [], universities: [], academicYears: [], exams: [], reports: [] }

const CatalogContext = createContext<CatalogContextValue | null>(null)

export function CatalogProvider({ children, repository = catalogRepository }: { children: ReactNode; repository?: CatalogRepository }) {
  const [status, setStatus] = useState<Status>('loading')
  const [data, setData] = useState<CatalogData>(EMPTY)
  const [downloadStats, setDownloadStats] = useState<Record<string, number>>(() => repository.getDownloadStats())

  const load = useCallback(() => {
    setStatus('loading')
    repository
      .loadCatalog()
      .then((loaded) => {
        setData(loaded)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [repository])

  useEffect(load, [load])

  // Retry automatically when the connection comes back after a failed load.
  useEffect(() => {
    if (status !== 'error') return
    window.addEventListener('online', load)
    return () => window.removeEventListener('online', load)
  }, [status, load])

  const index = useMemo(() => buildIndex(data), [data])

  const value = useMemo<CatalogContextValue>(() => {
    const update = (fn: (d: CatalogData) => CatalogData) => setData((d) => fn(d))
    return {
      status,
      data,
      index,
      repository,
      downloadStats,
      retry: load,
      recordDownload: (examId, kind) => {
        void repository.recordDownload(examId, kind).then(() => setDownloadStats(repository.getDownloadStats()))
      },
      saveExam: async (exam, files) => {
        await repository.saveExam(exam, files)
        update((d) => {
          const exists = d.exams.some((e) => e.id === exam.id)
          return { ...d, exams: exists ? d.exams.map((e) => (e.id === exam.id ? exam : e)) : [exam, ...d.exams] }
        })
      },
      deleteExam: async (id) => {
        await repository.deleteExam(id)
        update((d) => ({ ...d, exams: d.exams.filter((e) => e.id !== id), reports: d.reports.filter((r) => r.examId !== id) }))
      },
      setExamPublished: async (id, published) => {
        const exam = data.exams.find((e) => e.id === id)
        if (!exam) return
        const next = { ...exam, published, updatedAt: new Date().toISOString() }
        update((d) => ({ ...d, exams: d.exams.map((e) => (e.id === id ? next : e)) }))
        await repository.saveExam(next)
      },
      saveEntity: async (kind, entity) => {
        await repository.saveEntity(kind, entity)
        update((d) => {
          const list = d[kind] as Array<{ id: string }>
          const exists = list.some((item) => item.id === entity.id)
          return { ...d, [kind]: exists ? list.map((item) => (item.id === entity.id ? entity : item)) : [...list, entity] }
        })
      },
      deleteEntity: async (kind, id) => {
        await repository.deleteEntity(kind, id)
        update((d) => ({ ...d, [kind]: (d[kind] as Array<{ id: string }>).filter((item) => item.id !== id) }))
      },
      setAcademicYears: async (years) => {
        const sorted = [...years].sort((a, b) => a - b)
        await repository.saveAcademicYears(sorted)
        update((d) => ({ ...d, academicYears: sorted }))
      },
      createReport: async (report) => {
        await repository.createReport(report)
        update((d) => ({ ...d, reports: [report, ...d.reports] }))
      },
      setReportStatus: async (id, reportStatus) => {
        const report = data.reports.find((r) => r.id === id)
        if (!report) return
        const next = { ...report, status: reportStatus }
        update((d) => ({ ...d, reports: d.reports.map((r) => (r.id === id ? next : r)) }))
        await repository.updateReport(next)
      },
      deleteReport: async (id) => {
        await repository.deleteReport(id)
        update((d) => ({ ...d, reports: d.reports.filter((r) => r.id !== id) }))
      },
      resetSampleData: async () => {
        const fresh = await repository.resetToSample()
        setData(fresh)
        setDownloadStats({})
      },
    }
  }, [status, data, index, repository, downloadStats, load])

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext)
  if (!ctx) throw new Error('useCatalog must be used within CatalogProvider')
  return ctx
}
