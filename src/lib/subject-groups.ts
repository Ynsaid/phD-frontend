import type { ApiSubject, Lang } from '@/api/types'
import families from './subject-families.json' with { type: 'json' }
import { normalize } from './text.ts'

const bySlug = new Map(families.flatMap(family =>
  family.slugs.map(slug => [slug, family] as const)))

export function matchesSubject(subject: ApiSubject, tokens: string[]) {
  const terms = normalize([subject.name, subject.nameAr, subject.nameEn].filter(Boolean).join(' '))
  return tokens.every(token => terms.includes(token))
}

// Scope is the already filtered specialization. Never join paper lists or rewrite slugs.
export function subjectGroups(subjects: ApiSubject[], lang: Lang) {
  const groups = new Map<string, { key: string; title: string; items: ApiSubject[] }>()
  for (const subject of subjects) {
    const family = bySlug.get(subject.slug)
    const key = family?.fr ?? subject.id
    const group = groups.get(key) ?? { key, title: family?.[lang] ?? subject.name, items: [] as ApiSubject[] }
    group.items.push(subject)
    groups.set(key, group)
  }
  return [...groups.values()]
}
