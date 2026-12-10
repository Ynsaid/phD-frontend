import { api, ApiError } from './client'
import type { AdminExamFilters, ApiAdminExam, CreateExamInput, PaginatedResponse, UpdateExamInput } from './types'

const base = '/admin/exams'
const path = (id: string) => base + '/' + encodeURIComponent(id)
export type ExamAction = 'publish' | 'unpublish' | 'archive' | 'restore' | 'delete'

export const adminDocumentsApi = {
  async list(filters: AdminExamFilters = {}, signal?: AbortSignal) {
    const params = new URLSearchParams({ page: String(filters.page ?? 1), limit: String(filters.limit ?? 20) })
    if (filters.status) params.set('status', filters.status)
    const result = await api.get<PaginatedResponse<ApiAdminExam>>(base + '?' + params, { signal, cache: 'no-store' })
    if (!Array.isArray(result?.data) || !Number.isSafeInteger(result?.pagination?.total)) {
      throw new ApiError(500, 'Unexpected admin exams response')
    }
    return result
  },
  detail(id: string, signal?: AbortSignal) {
    return api.get<ApiAdminExam>(path(id), { signal, cache: 'no-store' })
  },
  create(input: CreateExamInput) {
    return api.post<ApiAdminExam>(base, input)
  },
  update(id: string, input: UpdateExamInput) {
    return api.patch<ApiAdminExam>(path(id), input)
  },
  async action(id: string, action: ExamAction) {
    if (action === 'delete') {
      await api.delete<unknown>(path(id))
    } else {
      await api.post<unknown>(path(id) + '/' + action, {})
    }
  },
}
