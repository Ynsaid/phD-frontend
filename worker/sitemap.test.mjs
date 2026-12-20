import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSitemap, sitemapResponse } from './sitemap.mjs';

const base = ['/', '/about', '/exams', '/fields', '/universities'];
const exam = '/exams/11111111-1111-4111-8111-111111111111';
const subject = '/fields/cs/ai/algorithms';
const xml = buildSitemap({ paths: [...base, exam, subject, exam] });

test('XML is absolute, canonical and deduplicated', () => {
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
  assert.match(xml, /xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9"/);
  assert.equal(xml.split('<url>').length - 1, 7);
  assert.ok(xml.includes('<loc>https://phdalgeria.space' + exam + '</loc>'));
  assert.ok(xml.includes('<loc>https://phdalgeria.space' + subject + '</loc>'));
});

test('rejects forbidden paths and unsafe input', () => {
  for (const item of ['/admin', '/api/v1/exams', '/exams?q=test', '/fields/a/../admin',
    '//other.example', 'https://other.example/', '/fields/x&y', '/files/test.pdf',
    '/specializations/ai', '/exams/not-a-uuid', '/fields/a/b/c/d']) {
    assert.throws(() => buildSitemap({ paths: [...base, item] }));
  }
});

test('rejects missing pages and excessive payloads', () => {
  assert.throws(() => buildSitemap({ paths: [] }));
  assert.throws(() => buildSitemap({ paths: [...base, ...Array(10000).fill(exam)] }));
});

test('GET and HEAD return XML with no upstream cookies or noindex header', async () => {
  for (const method of ['GET', 'HEAD']) {
    const source = Response.json({ paths: [...base, exam] }, {
      headers: { 'Set-Cookie': 'test=1', 'X-Robots-Tag': 'noindex' },
    });
    const response = await sitemapResponse(source, method);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /application\/xml/);
    assert.equal(response.headers.get('set-cookie'), null);
    assert.equal(response.headers.get('x-robots-tag'), null);
    assert.equal((await response.text()).length > 0, method === 'GET');
  }
});

test('fails on upstream errors and wrong content types', async () => {
  await assert.rejects(sitemapResponse(Response.json({}, { status: 503 }), 'GET'));
  await assert.rejects(sitemapResponse(new Response('<html>oops</html>'), 'GET'));
});
