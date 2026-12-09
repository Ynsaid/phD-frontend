
import { useQuery } from '@tanstack/react-query';

import { catalogApi } from '@/api/catalog.api';

import type {
  SubjectFilters,
} from '@/api/catalog.api';

export const catalogKeys = {
  all: ['catalog'] as const,

  fields: () =>
    [...catalogKeys.all, 'fields'] as const,

  specializations: (field?: string) =>
    [
      ...catalogKeys.all,
      'specializations',
      field ?? null,
    ] as const,

  subjects: (filters: SubjectFilters = {}) =>
    [
      ...catalogKeys.all,
      'subjects',
      filters.field ?? null,
      filters.specialization ?? null,
    ] as const,

  universities: () =>
    [...catalogKeys.all, 'universities'] as const,
};

// ==========================================
// FIELDS
// ==========================================

export function useFields() {
  return useQuery({
    queryKey: catalogKeys.fields(),

    queryFn: ({ signal }) =>
      catalogApi.getFields(signal),
  });
}

// ==========================================
// SPECIALIZATIONS
// ==========================================

export function useSpecializations(
  field?: string,
  enabled = true,
) {
  return useQuery({
    queryKey:
      catalogKeys.specializations(field),

    queryFn: ({ signal }) =>
      catalogApi.getSpecializations(
        field,
        signal,
      ),

    enabled,
  });
}

// ==========================================
// SUBJECTS
// ==========================================

export function useSubjects(
  filters: SubjectFilters = {},
  enabled = true,
) {
  return useQuery({
    queryKey: catalogKeys.subjects(filters),

    queryFn: ({ signal }) =>
      catalogApi.getSubjects(
        filters,
        signal,
      ),

    enabled:
      enabled &&
      (
        !filters.specialization ||
        Boolean(filters.field)
      ),
  });
}

// ==========================================
// UNIVERSITIES
// ==========================================

export function useUniversities() {
  return useQuery({
    queryKey: catalogKeys.universities(),

    queryFn: ({ signal }) =>
      catalogApi.getUniversities(signal),
  });
}
