import { api } from './client'
import type { ApiNamedEntity } from './types'

export const catalogKinds = ['fields', 'specializations', 'subjects', 'universities'] as const
export type CatalogKind = typeof catalogKinds[number]
export interface CatalogItem extends ApiNamedEntity {
  description?: string | null
  wilaya?: string | null
  field?: { id: string; name: string; slug: string }
  _count?: { subjects?: number; exams?: number; specializations?: number }
}
export interface CatalogInput {
  name: string
  nameAr?: string | null
  nameEn?: string | null
  slug: string
  description?: string | null
  wilaya?: string | null
  fieldId?: string
}
const path = (kind: CatalogKind, id?: string) => '/admin/' + kind + (id ? '/' + encodeURIComponent(id) : '')
const relation = (id: string) => path('specializations', id) + '/subjects'
export const adminCatalogApi = {
  list: (kind: CatalogKind, signal?: AbortSignal) => api.get<CatalogItem[]>(path(kind), { signal }),
  create: (kind: CatalogKind, input: CatalogInput) => api.post<CatalogItem>(path(kind), input),
  update: (kind: CatalogKind, id: string, input: Omit<CatalogInput, 'fieldId'>) => api.patch<CatalogItem>(path(kind,id), input),
  remove: (kind: CatalogKind, id: string) => api.delete<{ deleted: boolean; id: string }>(path(kind,id)),
  subjects: (id: string, signal?: AbortSignal) => api.get<CatalogItem[]>(relation(id), { signal }),
  assign: (id: string, subjectIds: string[]) => api.put<{ specializationId: string; subjectIds: string[]; totalSubjects: number; added: number; removed: number }>(relation(id), { subjectIds }),
}
