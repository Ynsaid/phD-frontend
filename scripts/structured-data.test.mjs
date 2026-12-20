import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildWebsite, buildBreadcrumbs, buildExamResource, serializeJsonLd } from '../src/lib/structured-data.ts'

const origin = 'https://phdalgeria.space'
const id = '11111111-1111-4111-8111-111111111111'
const examUrl = origin + '/exams/' + id
const exam = {
  id, title: 'Examen d’algorithmique', description: 'Sujet précédent',
  files: [{ kind: 'EXAM' }, { kind: 'SOLUTION' }],
}

test('site data is restricted to the canonical homepage', () => {
  assert.deepEqual(buildWebsite(origin + '/'), {
    '@context': 'https://schema.org', '@type': 'WebSite',
    '@id': origin + '/#website', name: 'PhD.dz', url: origin + '/',
  })
  for (const url of [null, origin + '/exams', origin + '/admin', 'https://example.org/']) {
    assert.equal(buildWebsite(url), null)
  }
})

test('breadcrumb positions, names and links reflect the localized visible trail', () => {
  const current = origin + '/fields/cs/ai'
  const data = buildBreadcrumbs(current, [
    { label: 'الرئيسية', to: '/' }, { label: 'الإعلام الآلي', to: '/fields/cs' },
    { label: 'الذكاء الاصطناعي' },
  ])
  assert.equal(data['@type'], 'BreadcrumbList')
  assert.deepEqual(data.itemListElement.map(x => [x.position, x.name, x.item]), [
    [1, 'الرئيسية', origin + '/'], [2, 'الإعلام الآلي', origin + '/fields/cs'],
    [3, 'الذكاء الاصطناعي', current],
  ])
})

test('rejects insufficient, invalid and external breadcrumb trails', () => {
  const url = origin + '/fields/cs'
  assert.equal(buildBreadcrumbs(url, [{ label: 'Current' }]), null)
  for (const to of ['//other.test', 'https://other.test/', '/admin', '/fields/../admin', '/exams?q=x']) {
    assert.equal(buildBreadcrumbs(url, [{ label: 'Previous', to }, { label: 'Current' }]), null)
  }
  assert.equal(buildBreadcrumbs(origin + '/admin', [{ label: 'Home', to: '/' }, { label: 'Admin' }]), null)
  assert.equal(buildBreadcrumbs(null, [{ label: 'Home', to: '/' }, { label: 'Current' }]), null)
})

test('exam data contains only the intended real content and page URL', () => {
  const data = buildExamResource(examUrl, { ...exam, secret: 'private', files: [{ kind: 'EXAM', url: 'signed-url' }] }, 'Algorithmique')
  assert.deepEqual(data['@type'], ['DigitalDocument', 'LearningResource'])
  assert.equal(data.url, examUrl)
  assert.equal(data.name, exam.title)
  assert.equal(data.description, exam.description)
  assert.equal(data.about.name, 'Algorithmique')
  assert.doesNotMatch(JSON.stringify(data), /private|signed-url|aggregateRating|review/)
})

test('unavailable, invalid or mismatched exam data is not described', () => {
  assert.equal(buildExamResource(null, exam, 'Algo'), null)
  assert.equal(buildExamResource(origin + '/exams', exam, 'Algo'), null)
  assert.equal(buildExamResource(examUrl.replace(id, '22222222-2222-4222-8222-222222222222'), exam, 'Algo'), null)
  assert.equal(buildExamResource(examUrl, { ...exam, files: [{ kind: 'SOLUTION' }] }, 'Algo'), null)
  assert.equal(buildExamResource(examUrl, { ...exam, title: '   ' }, 'Algo'), null)
})

test('empty optional fields are omitted; JSON-LD cannot break out into executable markup', () => {
  const title = '</script><script>alert(1)</script> & café \u2028 middle \u2029 end'
  const data = buildExamResource(examUrl, { ...exam, title, description: null }, '')
  assert.ok(!('description' in data))
  assert.ok(!('about' in data))
  const text = serializeJsonLd(data)
  assert.doesNotMatch(text, /[<>&\u2028\u2029]/)
  assert.equal(JSON.parse(text).name, title)
})
