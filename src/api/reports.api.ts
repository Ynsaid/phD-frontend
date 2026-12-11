import { api, ApiError } from './client'
import type { ApiExamStatus, PaginatedResponse } from './types'

export const reportReasons = ['WRONG_EXAM', 'CORRUPT_PDF', 'WRONG_SOLUTION', 'WRONG_CLASSIFICATION', 'DOWNLOAD_ISSUE', 'OTHER'] as const
export const reportStatuses = ['OPEN', 'RESOLVED', 'DISMISSED'] as const
export type ReportReason = typeof reportReasons[number]
export type ReportStatus = typeof reportStatuses[number]
export interface ApiReport {
  id: string
  examId: string
  reason: ReportReason
  message: string | null
  status: ReportStatus
  reviewedAt: string | null
  createdAt: string
  updatedAt: string
  exam: { id: string; title: string; status: ApiExamStatus }
}
export interface CreateReportInput {
  examId: string
  reason: ReportReason
  message?: string
}
export interface ReportFilters {
  status?: ReportStatus
  examId?: string
  page?: number
  limit?: number
}
export const reportsApi = {
  async create(input: CreateReportInput) {
    const result = await api.post<{ id: string; status: ReportStatus }>('/reports',input)
    if (!result || typeof result.id !== 'string' || result.status !== 'OPEN') {
      throw new ApiError(500, 'Unexpected report response')
    }
    return result
  },
  async list(filters: ReportFilters = {}, signal?: AbortSignal) {
    const params = new URLSearchParams({ page: String(filters.page ?? 1), limit: String(filters.limit ?? 20) })
    if (filters.status) params.set('status', filters.status)
    if (filters.examId) params.set('examId', filters.examId)
    const result = await api.get<PaginatedResponse<ApiReport>>('/admin/reports?' + params.toString(), { signal, cache: 'no-store' })
    if (!Array.isArray(result?.data) || !Number.isSafeInteger(result?.pagination?.total) ||
        result.pagination.total < 0 || !Number.isSafeInteger(result.pagination.totalPages)) {
      throw new ApiError(500, 'Unexpected reports response')
    }
    return result
  },
  async updateStatus(id: string, status: ReportStatus, expectedStatus: ReportStatus) {
    const result = await api.patch<ApiReport>('/admin/reports/' + encodeURIComponent(id) + '/status', { status, expectedStatus })
    if (!result || result.id !== id || result.status !== status) {
      throw new ApiError(500, 'Unexpected report status response')
    }
    return result
  },
}
