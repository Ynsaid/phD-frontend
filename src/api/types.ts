
export type Lang = 'ar' | 'fr' | 'en';

export type ApiExamStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'ARCHIVED';

export type ApiFileKind =
  | 'EXAM'
  | 'SOLUTION';

export type DocumentLanguage =
  | 'ar'
  | 'fr'
  | 'en'
  | 'mixed';

// ==========================================
// ACADEMIC CATALOG
// ==========================================

export interface ApiNamedEntity {
  id: string;
  name: string;
  nameAr: string | null;
  nameEn: string | null;
  slug: string;
}

export interface ApiField extends ApiNamedEntity {
  description: string | null;
}

export interface ApiSpecialization
  extends ApiNamedEntity {
  description: string | null;

  field: {
    id: string;
    name: string;
    slug: string;
  };

  _count: {
    subjects: number;
  };
}

export interface ApiSubject extends ApiNamedEntity {
  description: string | null;

  _count: {
    exams: number;
  };
}

export interface ApiUniversity
  extends ApiNamedEntity {
  wilaya: string | null;

  _count: {
    exams: number;
  };
}

// ==========================================
// FILES
// ==========================================

export interface ApiExamFile {
  id: string;
  kind: ApiFileKind;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  pageCount: number | null;
}

export interface ApiFileAccessLink {
  url: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  expiresIn: number;
}

// ==========================================
// PUBLIC EXAMS
// ==========================================

export interface ApiExamSpecialization
  extends ApiNamedEntity {
  field: ApiNamedEntity;
}

export interface ApiExam {
  id: string;
  title: string;
  description: string | null;

  academicYearStart: number;
  academicYear: string;

  language: string | null;

  publishedAt: string | null;
  createdAt: string;

  subject: ApiNamedEntity;

  university: ApiNamedEntity & {
    wilaya: string | null;
  };

  specializations: ApiExamSpecialization[];

  files: ApiExamFile[];

  hasSolution: boolean;
}

// ==========================================
// PAGINATION
// ==========================================

export interface ApiPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: ApiPagination;
}

// ==========================================
// AUTHENTICATION
// ==========================================

export interface ApiAdmin {
  id: string;
  name: string;
  email: string;
  role: 'admin';
}

// ==========================================
// ADMIN EXAMS
// ==========================================

export interface ApiAdminExam {
  id: string;
  title: string;
  description: string | null;

  status: ApiExamStatus;

  academicYearStart: number;
  language: string | null;

  subjectId: string;
  universityId: string;

  publishedAt: string | null;
  createdAt: string;
  downloadCount?: number;
  updatedAt: string;

  subject: {
    id: string;
    name: string;
    slug: string;
  };

  university: {
    id: string;
    name: string;
    slug: string;
  };

  specializations: {
    specializationId: string;

    specialization: {
      id: string;
      name: string;
      slug: string;
    };
  }[];

  files: ApiExamFile[];
}

export interface CreateExamInput {
  title: string;
  description?: string | null;

  subjectId: string;
  universityId: string;

  specializationIds: string[];

  academicYearStart: number;

  language?: DocumentLanguage | null;
}

export type UpdateExamInput =
  Partial<CreateExamInput>;

export type AdminExamSort = 'NEWEST' | 'OLDEST' | 'YEAR_DESC' | 'YEAR_ASC' | 'DOWNLOADS_DESC' | 'DOWNLOADS_ASC';

export interface AdminExamListResponse extends PaginatedResponse<ApiAdminExam> {
  counts?: Record<ApiExamStatus, number>;
}

export interface AdminExamFilters {
  sort?: AdminExamSort;
  status?: ApiExamStatus;
  page?: number;
  limit?: number;
}
