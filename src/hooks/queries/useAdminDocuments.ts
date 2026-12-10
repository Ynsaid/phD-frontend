import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAdminAuth } from '@/admin/AdminAuth'
import { ApiError } from '@/api/client'
import { adminDocumentsApi, type ExamAction } from '@/api/admin-documents.api'
import type { AdminExamFilters, CreateExamInput } from '@/api/types'

const retry = (failureCount: number, error: Error) =>
  !(error instanceof ApiError && [400, 401, 403, 404, 409, 429].includes(error.status)) && failureCount < 1

export function useAdminDocuments(filters: AdminExamFilters) {
  const { admin, status, pending } = useAdminAuth()
  return useQuery({
    queryKey: ['admin', admin?.id ?? null, 'documents', filters] as const,
    queryFn: ({ signal }) => adminDocumentsApi.list(filters, signal),
    enabled: status === 'authenticated' && !!admin && pending !== 'signingOut',
    staleTime: 0, gcTime: 0, retry, refetchOnMount: 'always',
  })
}

export function useAdminDocument(id: string, enabled = true) {
  const { admin, status, pending } = useAdminAuth()
  return useQuery({
    queryKey: ['admin', admin?.id ?? null, 'document', id] as const,
    queryFn: ({ signal }) => adminDocumentsApi.detail(id, signal),
    enabled: enabled && !!id && status === 'authenticated' && !!admin && pending !== 'signingOut',
    staleTime: 0, gcTime: 0, retry, refetchOnMount: 'always',
  })
}

type Change =
  | { kind: 'create'; input: CreateExamInput }
  | { kind: 'update'; id: string; input: CreateExamInput }
  | { kind: 'action'; id: string; action: ExamAction }

export function useAdminDocumentMutation() {
  const { admin, status, pending } = useAdminAuth()
  const cache = useQueryClient()
  return useMutation({
    mutationFn: async (change: Change) => {
      if (!admin || status !== 'authenticated' || pending === 'signingOut') {
        throw new ApiError(401, 'Authentication required')
      }
      if (change.kind === 'create') return adminDocumentsApi.create(change.input)
      if (change.kind === 'update') return adminDocumentsApi.update(change.id, change.input)
      await adminDocumentsApi.action(change.id, change.action)
      return null
    },
    retry: false,
    // Refetch even after an uncertain connection error: never retry a write blindly.
    onSettled: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['admin', admin?.id ?? null] }),
        cache.invalidateQueries({ queryKey: ['exams'] }),
        cache.invalidateQueries({ queryKey: ['catalog'] }),
      ])
    },
  })
}
