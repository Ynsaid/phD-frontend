
export interface ApiField {
  id: string;
  name: string;
  nameAr: string | null;
  nameEn: string | null;
  slug: string;
  description: string | null;
}

export interface ApiSpecialization {
  id: string;
  name: string;
  nameAr: string | null;
  nameEn: string | null;
  slug: string;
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

export interface ApiSubject {
  id: string;
  name: string;
  nameAr: string | null;
  nameEn: string | null;
  slug: string;
  description: string | null;

  _count: {
    exams: number;
  };
}

export interface ApiUniversity {
  id: string;
  name: string;
  nameAr: string | null;
  nameEn: string | null;
  slug: string;
  wilaya: string | null;

  _count: {
    exams: number;
  };
}

export interface ApiAdmin {
  id: string;
  name: string;
  email: string;
  role: 'admin';
}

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
