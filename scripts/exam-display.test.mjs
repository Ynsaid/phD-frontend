import test from 'node:test';
import assert from 'node:assert/strict';
import { examDisplay } from '../src/lib/exam-display.mjs';
import { buildSocialMetadata } from '../worker/social-metadata.mjs';

const exam = {
  title: 'Analyse de données — Ouargla — 2018–2019 — Sujet 1 — Variante 2',
  university: { name: 'Ouargla' }, academicYear: '2018-2019',
  description: 'Source: https://github.com/example/archive/tree/main/file\nCopie annotée.',
};

test('separates model details, keeps contextual notes and leaves the data intact', () => {
  const data = Object.freeze({ ...exam });
  const view = examDisplay(data, 'ar');
  assert.equal(view.title, 'Analyse de données');
  assert.equal(view.badge, 'موضوع 1 · نموذج 2');
  assert.equal(view.description, 'Copie annotée.');
  assert.match(view.fullTitle, /Ouargla · 2018-2019/);
  assert.equal(examDisplay(data, 'fr').badge, 'Sujet 1 · Version 2');
  assert.equal(examDisplay(data, 'en').badge, 'Paper 1 · Version 2');
});

test('preserves custom titles and uncertain years', () => {
  for (const title of ['TCP/IP — Réseaux', 'A — B — 2010-2011', 'Multi-agents']) {
    assert.equal(examDisplay({ ...exam, title }).title, title);
  }
});

test('shared exam cards omit raw import links', () => {
  const id = '11111111-1111-4111-8111-111111111111';
  const meta = buildSocialMetadata({kind:'exam', path:'/exams/' + id, id},
    {...exam, id, files:[{kind:'EXAM'}]});
  assert.equal(meta.description, 'Copie annotée.');
  assert.doesNotMatch(meta.title, /Variante|—/);
});
