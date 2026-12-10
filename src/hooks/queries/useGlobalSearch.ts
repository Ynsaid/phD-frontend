import { useEffect, useState } from 'react'

import { useQuery } from '@tanstack/react-query'

import { examsApi } from '@/api/exams.api'

import { examKeys } from './useExams'

// ==========================================
// CONFIGURATION
// ==========================================

const SEARCH_DELAY = 350

const MIN_QUERY_LENGTH = 2

const MAX_QUERY_LENGTH = 100

const SEARCH_LIMIT = 6

// ==========================================
// DEBOUNCE
// ==========================================

export function useSearchDebounce(
  value: string,
  delay = SEARCH_DELAY,
) {
  const [debouncedValue, setDebouncedValue] =
    useState(value)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      window.clearTimeout(timer)
    }
  }, [value, delay])

  return debouncedValue
}

// ==========================================
// GLOBAL SEARCH
// ==========================================

export function useGlobalSearch(
  query: string,
  enabled = true,
) {
  const normalizedQuery = query
    .trim()
    .slice(0, MAX_QUERY_LENGTH)

  const debouncedQuery =
    useSearchDebounce(normalizedQuery)

  const isDebouncing =
    normalizedQuery !== debouncedQuery

  const canSearch =
    enabled &&
    !isDebouncing &&
    debouncedQuery.length >= MIN_QUERY_LENGTH

  const filters = {
    q: debouncedQuery,
    page: 1,
    limit: SEARCH_LIMIT,
    sort: 'recent' as const,
  }

  const search = useQuery({
    queryKey: examKeys.list(filters),

    queryFn: ({ signal }) =>
      examsApi.getAll(filters, signal),

    enabled: canSearch,

    staleTime: 30_000,

    gcTime: 5 * 60 * 1000,

    retry: 1,

    refetchOnWindowFocus: false,
  })

  return {
    results: canSearch
      ? search.data?.data ?? []
      : [],

    total: canSearch
      ? search.data?.pagination.total ?? 0
      : 0,

    isLoading:
      normalizedQuery.length >= MIN_QUERY_LENGTH &&
      (
        isDebouncing ||
        (canSearch && search.isPending)
      ),

    isError: canSearch && search.isError,

    canSearch,

    normalizedQuery,

    refetch: search.refetch,
  }
}