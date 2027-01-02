import test from 'node:test'
import assert from 'node:assert/strict'
import { subjectGroups, matchesSubject } from '../src/lib/subject-groups.ts'
import families from '../src/lib/subject-families.json' with { type: 'json' }

test('each curated slug appears only once and grouping preserves every record', () => {
  const slugs = families.flatMap(f => f.slugs)
  assert.equal(new Set(slugs).size, slugs.length)
  const subjects = slugs.map((slug, id) => Object.freeze({ id, slug, name: slug }))
  for (const lang of ['ar', 'fr', 'en']) {
    const groups = subjectGroups(subjects, lang)
    assert.ok(groups.every(g => g.title))
    const rows = groups.flatMap(g => g.items)
    assert.equal(rows.length, subjects.length)
    for (const item of subjects) assert.ok(rows.includes(item))
  }
})

test('search matches individual subjects, never their neighbours', () => {
  const a = { id: 'a', slug: 'algorithmique-avancee', name: 'Algorithmique avancée' }
  const b = { id: 'b', slug: 'algorithmique-avancee-et-complexite', name: 'Algorithmique avancée et complexité' }
  const c = { id: 'c', slug: 'unknown', name: 'Algorithmique' }
  assert.deepEqual(subjectGroups([a,b,c], 'fr').map(g => g.items), [[a,b],[c]])
  assert.deepEqual([a,b,c].filter(s => matchesSubject(s,['complexite'])), [b])
  assert.deepEqual(subjectGroups([b], 'ar')[0].items, [b])
})
