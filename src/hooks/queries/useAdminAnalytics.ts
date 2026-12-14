import { useQuery } from '@tanstack/react-query'
import { useAdminAuth } from '@/admin/AdminAuth'
import { analyticsApi } from '@/api/analytics.api'

export function useAdminAnalytics() {
  const { admin, status, pending } = useAdminAuth()
  return useQuery({
    queryKey: ['admin', admin?.id ?? null, 'analytics'] as const,
    queryFn: ({ signal }) => analyticsApi.overview(signal),
    enabled: status === 'authenticated' && !!admin && !pending,
    staleTime: 15_000,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: true,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  })
}
