import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.mjs';

const origin = 'https://phd-archive-staging.younesaidjan6.workers.dev';
const target =
  'https://p01--phd-archive-staging--9h6nymp96xgw.code.run';

test('public JSON API uses fixed origin and keeps SPA separate', async (t) => {
  const env = { ASSETS: { fetch: async () => new Response('SPA') } };
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push([String(url), init]);
    return Response.json([]);
  });
  assert.equal(await (await worker.fetch(new Request(origin + '/exams'), env)).text(), 'SPA');
  const response = await worker.fetch(new Request(origin + '/api/v1/fields'), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], target + '/api/v1/fields');
  assert.equal(calls[0][1].redirect, 'manual');
});

test('normal same-origin write streams the body and preserves response cookie', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(String(url), target + '/api/v1/reports');
    assert.equal(init.headers.get('origin'), origin);
    assert.equal(await new Response(init.body).text(), '{"reason":"OTHER"}');
    const headers = new Headers({'Content-Type':'application/json'});
    headers.append('Set-Cookie','example=1; Secure; HttpOnly; SameSite=Lax; Path=/');
    headers.append('Set-Cookie','example2=2; Secure; HttpOnly; SameSite=Lax; Path=/');
    return new Response('{}', {status:201, headers});
  });
  const request = new Request(origin + '/api/v1/reports', {
    method: 'POST',
    headers: {'Origin':origin,'Content-Type':'application/json'},
    body: '{"reason":"OTHER"}',
  });
  const result = await worker.fetch(request, {});
  assert.equal(result.status,201);
  assert.equal(result.headers.getSetCookie().length,2);
});

test('unavailable upstream is returned as JSON 503', async (t) => {
  t.mock.method(globalThis,'fetch',async()=>new Response('<html>Starting</html>',{headers:{'Content-Type':'text/html'}}));
  const result = await worker.fetch(new Request(origin + '/api/v1/health'), {});
  assert.equal(result.status,503);
  assert.equal((await result.json()).statusCode,503);
});

