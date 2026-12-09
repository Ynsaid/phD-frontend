import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { PAGE_SIZE, parseExamQuery, serializeExamQuery, type ExamQuery } from '@/lib/exam-query'

/**
 * Filters, sort and view live in the URL: results are shareable and survive
 * Back navigation from an exam page. Updates replace the history entry and keep scroll position.
 */
export function useExamQueryState() {
  const [params, setParams] = useSearchParams()
  const query = useMemo(() => parseExamQuery(params), [params])

  const update = useCallback(
    (patch: Partial<ExamQuery>) => {
      setParams(
        (prev) => {
          const next = { ...parseExamQuery(prev), ...patch }
          if (!('show' in patch)) next.show = PAGE_SIZE
          return serializeExamQuery(next)
        },
        { replace: true, preventScrollReset: true },
      )
    },
    [setParams],
  )

  const clearFilters = useCallback(
    () => update({ q: '', uni: [], year: [], spec: [], subject: [], available: false, solution: false }),
    [update],
  )

  return { query, update, clearFilters }
}
