import { useQuery } from '@tanstack/react-query'
import { useAdminAuth } from '@/admin/AdminAuth'
import { reportsApi, type ReportFilters } from '@/api/reports.api'

export const reportKeys = {
  root: (adminId: string | null) => ['admin', adminId, 'reports'] as const,
  list: (adminId: string | null, filters: ReportFilters) => [...reportKeys.root(adminId), 'list', filters] as const,
  openCount: (adminId: string | null) => [...reportKeys.root(adminId), 'open-count'] as const,
}
export function useAdminReports(filters: ReportFilters) {
  const { admin,status,pending } = useAdminAuth()
  return useQuery({
    queryKey: reportKeys.list(admin?.id ?? null,filters),
    queryFn: ({signal}) => reportsApi.list(filters,signal),
    enabled: status === 'authenticated' && !!admin && !pending,
    staleTime: 0, gcTime: 0, retry: false,
    refetchOnWindowFocus: true,
  })
}
export function useOpenReportCount() {
  const { admin,status,pending } = useAdminAuth()
  return useQuery({
    queryKey: reportKeys.openCount(admin?.id ?? null),
    queryFn: async ({signal}) => (await reportsApi.list({status:'OPEN',page:1,limit:1},signal)).pagination.total,
    enabled: status === 'authenticated' && !!admin && !pending,
    staleTime: 15_000, gcTime: 0, retry: false,
    refetchInterval: 30_000, refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  })
}
