import { api, ApiError, API_BASE_URL } from './client'
import type { ApiExamFile, ApiFileKind } from './types'

export const MAX_PDF_BYTES = 20 * 1024 * 1024
const base = (examId: string) => '/admin/exams/' + encodeURIComponent(examId) + '/files'

export interface UploadProgress {
  loaded: number
  total: number | null
  percent: number | null
}

export const adminFilesApi = {
  upload(examId: string, kind: ApiFileKind, file: File, options: {
    signal: AbortSignal
    onProgress: (progress: UploadProgress) => void
  }): Promise<ApiExamFile> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      const cancel = () => xhr.abort()
      if (options.signal.aborted) {
        reject(new DOMException('Upload cancelled', 'AbortError'))
        return
      }

      const cleanup = () => options.signal.removeEventListener('abort', cancel)
      xhr.open('POST', API_BASE_URL + base(examId) + '/' + kind)
      xhr.withCredentials = true
      xhr.timeout = 300_000
      xhr.setRequestHeader('Accept', 'application/json')
      xhr.upload.onprogress = event => options.onProgress({
        loaded: event.loaded,
        total: event.lengthComputable ? event.total : null,
        percent: event.lengthComputable && event.total > 0
          ? Math.min(100, Math.floor(event.loaded / event.total * 100)) : null,
      })
      xhr.upload.onload = () => options.onProgress({ loaded: file.size, total: file.size, percent: 100 })
      xhr.onload = () => {
        cleanup()
        let payload: unknown
        try { payload = JSON.parse(xhr.responseText) } catch { payload = null }
        if (xhr.status < 200 || xhr.status >= 300) {
          const message = payload && typeof payload === 'object' && 'message' in payload
            ? payload.message : null
          reject(new ApiError(xhr.status, typeof message === 'string' ? message : 'Upload failed', payload))
          return
        }
        const uploaded = payload as ApiExamFile | null
        if (!uploaded || typeof uploaded.id !== 'string' || uploaded.kind !== kind) {
          reject(new ApiError(500, 'Unexpected upload response'))
          return
        }
        resolve(uploaded)
      }
      xhr.onerror = () => { cleanup(); reject(new ApiError(0, 'Unable to connect to the server')) }
      xhr.ontimeout = () => { cleanup(); reject(new ApiError(0, 'Upload timed out')) }
      xhr.onabort = () => { cleanup(); reject(new DOMException('Upload cancelled', 'AbortError')) }
      const form = new FormData()
      form.append('file', file, file.name)
      options.signal.addEventListener('abort', cancel, { once: true })
      try { xhr.send(form) } catch (error) { cleanup(); reject(error) }
    })
  },

  remove(examId: string, fileId: string) {
    return api.delete<{ deleted: boolean; fileId: string; cleanupScheduled: boolean }>(
      base(examId) + '/' + encodeURIComponent(fileId),
    )
  },
}
