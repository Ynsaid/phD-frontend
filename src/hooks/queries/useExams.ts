
import {
  useQuery,
} from '@tanstack/react-query';

import {
  examsApi,
} from '@/api/exams.api';

import type {
  ExamFilters,
} from '@/api/exams.api';

export const examKeys = {
  all: ['exams'] as const,

  lists: () =>
    [...examKeys.all, 'list'] as const,

  list: (filters: ExamFilters) =>
    [
      ...examKeys.lists(),
      filters,
    ] as const,

  details: () =>
    [...examKeys.all, 'detail'] as const,

  detail: (id: string) =>
    [
      ...examKeys.details(),
      id,
    ] as const,
};

export function useExams(
  filters: ExamFilters = {},
) {
  const normalizedFilters: ExamFilters = {
    ...filters,

    q: filters.q?.trim() || undefined,

    page: filters.page ?? 1,

    limit: filters.limit ?? 20,

    sort: filters.sort ?? 'year',
  };

  return useQuery({
    queryKey:
      examKeys.list(normalizedFilters),

    queryFn: ({ signal }) =>
      examsApi.getAll(
        normalizedFilters,
        signal,
      ),

    enabled:
      !normalizedFilters.specialization ||
      Boolean(normalizedFilters.field),
  });
}

export function useExam(id: string) {
  return useQuery({
    queryKey: examKeys.detail(id),

    queryFn: ({ signal }) =>
      examsApi.getById(id, signal),

    enabled: Boolean(id),
  });
}
