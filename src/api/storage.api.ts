
import { api } from './client';

import type {
  ApiExamFile,
  ApiFileKind,
  ApiFileAccessLink,
} from './types';

export const storageApi = {
  getPreviewUrl(
    fileId: string,
    signal?: AbortSignal,
  ) {
    return api.get<ApiFileAccessLink>(
      `/files/${encodeURIComponent(fileId)}/preview`,
      { signal },
    );
  },

  getDownloadUrl(
    fileId: string,
    signal?: AbortSignal,
  ) {
    return api.get<ApiFileAccessLink>(
      `/files/${encodeURIComponent(fileId)}/download`,
      { signal },
    );
  },

  uploadFile(
    examId: string,
    kind: ApiFileKind,
    file: File,
    signal?: AbortSignal,
  ) {
    const form = new FormData();

    form.append('file', file);

    return api.post<ApiExamFile>(
      `/admin/exams/${encodeURIComponent(examId)}/files/${kind}`,
      form,
      {
        signal,
        timeout: 120_000,
      },
    );
  },

  removeFile(
    examId: string,
    fileId: string,
  ) {
    return api.delete<{
      deleted: boolean;
      fileId: string;
      cleanupScheduled: boolean;
    }>(
      `/admin/exams/${encodeURIComponent(examId)}/files/${encodeURIComponent(fileId)}`,
    );
  },
};
