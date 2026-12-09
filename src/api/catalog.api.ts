
import { api } from './client';

import type {
  ApiField,
  ApiSpecialization,
  ApiSubject,
  ApiUniversity,
} from './types';

export interface SubjectFilters {
  field?: string;
  specialization?: string;
}

export const catalogApi = {
  getFields(signal?: AbortSignal) {
    return api.get<ApiField[]>(
      '/fields',
      { signal },
    );
  },

  getSpecializations(
    field?: string,
    signal?: AbortSignal,
  ) {
    const params = new URLSearchParams();

    if (field) {
      params.set('field', field);
    }

    const query = params.toString();

    return api.get<ApiSpecialization[]>(
      `/specializations${query ? `?${query}` : ''}`,
      { signal },
    );
  },

  getSubjects(
    filters: SubjectFilters = {},
    signal?: AbortSignal,
  ) {
    const params = new URLSearchParams();

    if (filters.field) {
      params.set('field', filters.field);
    }

    if (filters.specialization) {
      if (!filters.field) {
        throw new Error(
          'Field is required when filtering by specialization',
        );
      }

      params.set(
        'specialization',
        filters.specialization,
      );
    }

    const query = params.toString();

    return api.get<ApiSubject[]>(
      `/subjects${query ? `?${query}` : ''}`,
      { signal },
    );
  },

  getUniversities(signal?: AbortSignal) {
    return api.get<ApiUniversity[]>(
      '/universities',
      { signal },
    );
  },
};
