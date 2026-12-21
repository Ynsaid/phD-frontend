import type { ApiAdminExam, AdminExamFilters, PaginatedResponse } from '@/api/types'

export type Draft = Pick<ApiAdminExam, 'id' | 'title' | 'status' | 'files'>
export type PublishOutcome = 'published' | 'alreadyPublished' | 'missingPdf' | 'failed' | 'uncertain' | 'notAttempted'
export interface PublishResult {
  id: string
  title: string
  outcome: PublishOutcome
  error?: unknown
}
export interface DraftSnapshot {
  eligible: Draft[]
  missing: Draft[]
}
export interface BulkApi {
  list(filters: AdminExamFilters, signal?: AbortSignal): Promise<PaginatedResponse<ApiAdminExam>>
  detail(id: string, signal?: AbortSignal): Promise<ApiAdminExam>
  action(id: string, action: 'publish'): Promise<void>
}
const PAGE_SIZE = 50
const MAX_PAGES = 1000

export async function scanDrafts(api: BulkApi, signal: AbortSignal): Promise<DraftSnapshot> {
  const seen = new Set<string>()
  const eligible: Draft[] = []
  const missing: Draft[] = []
  let expectedTotal: number | undefined
  for (let page = 1; page <= MAX_PAGES; page++) {
    signal.throwIfAborted()
    const result = await api.list({ page, limit: PAGE_SIZE, status: 'DRAFT' }, signal)
    signal.throwIfAborted()
    const p = result.pagination
    if (!p || !Array.isArray(result.data) || !Number.isSafeInteger(p.total) || p.total < 0 ||
        p.page !== page || p.limit !== PAGE_SIZE || p.total > MAX_PAGES * PAGE_SIZE ||
        typeof p.hasNextPage !== 'boolean') {
      throw new Error('Invalid draft pagination')
    }
    if (expectedTotal === undefined) expectedTotal = p.total
    if (p.total !== expectedTotal) throw new Error('Draft catalog changed while scanning')
    for (const item of result.data) {
      if (!item.id || typeof item.title !== 'string' || seen.has(item.id) ||
          item.status !== 'DRAFT' || !Array.isArray(item.files)) {
        throw new Error('Draft catalog changed while scanning')
      }
      seen.add(item.id)
      ;(item.files.some(file => file.kind === 'EXAM') ? eligible : missing).push(item)
    }
    if (!p.hasNextPage) {
      if (seen.size !== expectedTotal) throw new Error('Incomplete draft snapshot')
      return { eligible, missing }
    }
    if (seen.size >= expectedTotal || result.data.length !== PAGE_SIZE) {
      throw new Error('Inconsistent draft pagination')
    }
  }
  throw new Error('Draft pagination limit exceeded')
}

function statusOf(error: unknown) {
  return error && typeof error === 'object' && 'status' in error && typeof error.status === 'number'
    ? error.status : undefined
}
export const initialResults = (snapshot: DraftSnapshot): PublishResult[] =>
  snapshot.missing.map(({ id, title }) => ({ id, title, outcome: 'missingPdf' }))

function wait(ms: number, signal: AbortSignal): Promise<void> {
  if (ms <= 0 || signal.aborted) return Promise.resolve()
  return new Promise(resolve => {
    const done = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', done)
      resolve()
    }
    const timer = setTimeout(done, ms)
    signal.addEventListener('abort', done, { once: true })
  })
}

/** No write is replayed. Without a confirmed response, read once or report uncertain. */
export async function publishSnapshot(
  api: BulkApi,
  snapshot: DraftSnapshot,
  signal: AbortSignal,
  onProgress: (results: PublishResult[]) => void,
  delayMs = 1100,
): Promise<PublishResult[]> {
  const results = initialResults(snapshot)
  const record = (draft: Draft, outcome: PublishOutcome, error?: unknown) => {
    results.push({ id: draft.id, title: draft.title, outcome, error })
    onProgress([...results])
  }
  let stopped = false
  for (const draft of snapshot.eligible) {
    if (stopped || signal.aborted) {
      record(draft, 'notAttempted')
      continue
    }
    try {
      await api.action(draft.id, 'publish')
      record(draft, 'published')
    } catch (error) {
      const status = statusOf(error)
      if (status === 401 || status === 403 || status === 429) {
        record(draft, 'failed', error)
        stopped = true
        continue
      }
      const uncertain = status === undefined || status === 0 || status === 408 || status >= 500
      // A non-2xx response may have arrived after a successful transaction.
      if ((uncertain || status === 409) && !signal.aborted) {
        try {
          const detail = await api.detail(draft.id, signal)
          if (detail.id === draft.id && detail.status === 'PUBLISHED') {
            record(draft, 'alreadyPublished')
            await wait(delayMs, signal)
            continue
          }
        } catch (readError) {
          const readStatus = statusOf(readError)
          if (readStatus === 401 || readStatus === 403 || readStatus === 429) stopped = true
          // Never resend an uncertain publication.
        }
      }
      record(draft, uncertain ? 'uncertain' : 'failed', error)
    }
    await wait(delayMs, signal)
  }
  return results
}
