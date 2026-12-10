import { api, ApiError } from './client'
import type { ApiAdminExam, ApiExamStatus, PaginatedResponse } from './types'

export interface AdminOverviewData {
  total: number
  published: number
  drafts: number
  archived: number
  exams: ApiAdminExam[]
}

async function getPage(limit: number, signal?: AbortSignal, status?: ApiExamStatus) {
  const params = new URLSearchParams({ page: '1', limit: String(limit) })
  if (status) params.set('status', status)

  const result = await api.get<PaginatedResponse<ApiAdminExam>>(
    '/admin/exams?' + params.toString(),
    { signal, cache: 'no-store' },
  )

  // Do not display a misleading zero if the API contract does not match.
  if (!Array.isArray(result?.data) ||
      !Number.isSafeInteger(result?.pagination?.total) ||
      result.pagination.total < 0) {
    throw new ApiError(500, 'Unexpected admin exams response')
  }

  return result
}

export const adminOverviewApi = {
  async get(signal?: AbortSignal): Promise<AdminOverviewData> {
    const [all, published, drafts, archived] = await Promise.all([
      getPage(10, signal),
      getPage(1, signal, 'PUBLISHED'),
      getPage(1, signal, 'DRAFT'),
      getPage(1, signal, 'ARCHIVED'),
    ])

    return {
      total: all.pagination.total,
      published: published.pagination.total,
      drafts: drafts.pagination.total,
      archived: archived.pagination.total,
      exams: all.data,
    }
  },
}
