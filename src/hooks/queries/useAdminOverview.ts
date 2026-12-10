import { useQuery } from '@tanstack/react-query'
import { useAdminAuth } from '@/admin/AdminAuth'
import { ApiError } from '@/api/client'
import { adminOverviewApi } from '@/api/admin-overview.api'

export function useAdminOverview() {
  const { admin, status, pending } = useAdminAuth()

  return useQuery({
    queryKey: ['admin', admin?.id ?? null, 'overview'] as const,
    queryFn: ({ signal }) => adminOverviewApi.get(signal),
    enabled: status === 'authenticated' && Boolean(admin?.id) && pending !== 'signingOut',
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    retry: (failureCount, error) =>
      !(error instanceof ApiError && [401, 403, 429].includes(error.status)) &&
      failureCount < 1,
  })
}
