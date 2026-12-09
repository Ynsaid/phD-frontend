
import { api } from './client';

import type {
  ApiExam,
  PaginatedResponse,
} from './types';

export interface ExamFilters {
  q?: string;

  field?: string;
  specialization?: string;
  subject?: string;
  university?: string;

  year?: number;

  hasSolution?: boolean;

  sort?: 'year' | 'recent' | 'title';

  page?: number;
  limit?: number;
}

export const examsApi = {
  getAll(
    filters: ExamFilters = {},
    signal?: AbortSignal,
  ) {
    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(filters)) {
      if (
        value !== undefined &&
        value !== null &&
        value !== ''
      ) {
        params.set(key, String(value));
      }
    }

    const query = params.toString();

    return api.get<PaginatedResponse<ApiExam>>(
      `/exams${query ? `?${query}` : ''}`,
      { signal },
    );
  },

  getById(
    id: string,
    signal?: AbortSignal,
  ) {
    return api.get<ApiExam>(
      `/exams/${encodeURIComponent(id)}`,
      { signal },
    );
  },
};
