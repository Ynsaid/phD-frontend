
import type { Lang } from '@/api/types';

interface NamedEntity {
  name: string;
  nameAr?: string | null;
  nameEn?: string | null;
}

export function getLocalizedName(
  entity: NamedEntity,
  language: string,
): string {
  const lang = language
    .toLowerCase()
    .split('-')[0];

  switch (lang) {
    case 'ar':
      return entity.nameAr?.trim() || entity.name;

    case 'en':
      return entity.nameEn?.trim() || entity.name;

    case 'fr':
    default:
      return entity.name;
  }
}

export function normalizeLanguage(
  language: string,
): Lang {
  const lang = language
    .toLowerCase()
    .split('-')[0];

  if (lang === 'ar' || lang === 'en') {
    return lang;
  }

  return 'fr';
}
