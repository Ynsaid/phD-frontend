import { api, ApiError } from './client'

export interface AdminAnalytics {
  visits: number
  downloadRequests: string
  storedBytes: string
}

const validDecimal = (value: unknown): value is string =>
  typeof value === 'string' && /^(0|[1-9]\d{0,18})$/.test(value)

export const analyticsApi = {
  async overview(signal?: AbortSignal): Promise<AdminAnalytics> {
    const result = await api.get<AdminAnalytics>('/admin/analytics', {
      signal,
      cache: 'no-store',
    })
    if (
      !result ||
      !Number.isSafeInteger(result.visits) ||
      result.visits < 0 ||
      !validDecimal(result.downloadRequests) ||
      !validDecimal(result.storedBytes)
    ) {
      throw new ApiError(500, 'Unexpected analytics response')
    }
    return result
  },
}
