import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveSocialRoute, buildSocialMetadata, renderSocialTags, createMetadataLoader,
  socialAssetRequest, addSocialMetadata } from './social-metadata.mjs';
const site = 'https://phdalgeria.space', origin = 'https://api.example.com';
const id = 'a7e6cc8a-9287-4b62-8c69-fafa9e1906b0';
const secret = 'a'.repeat(64); // Synthetic test value, not a runtime credential.
const route = path => resolveSocialRoute(site + path);
const req = (path, extra = {}) => new Request(site + path, {headers:{'CF-Connecting-IP':'192.0.2.1', ...extra}});
const json = data => Response.json(data);
const exam = { id, title:'Algorithms & AI', description:null, academicYear:'2024–2025',
  subject:{name:'Algorithms'}, university:{name:'Example university'},
  files:[{kind:'EXAM',objectKey:'PRIVATE-KEY', url:'https://private.example/signed'}] };

test('recognized public routes and canonical tracking parameters', () => {
  assert.deepEqual(route('/?utm_source=social'), {kind:'static',path:'/'});
  assert.equal(route('/exams/?page=1&sort=year&fbclid=abc').path, '/exams');
  for (const p of ['/admin','/api/v1/health','/exams?page=2','/exams?field=cs',
    '/exams?page=1&page=2','/fields/cs//','/fields/../admin','/fields/cs?unknown=1',
    '/unknown','/og-image-v1.png','/exams/not-a-uuid']) assert.equal(route(p), null, p);
  assert.equal(resolveSocialRoute('https://example.com/'),null);
  assert.equal(resolveSocialRoute(site + '/#fragment'),null);
});
test('public API mapping and scope', () => {
  assert.equal(route('/fields/cs').apiPath, '/api/v1/fields');
  assert.equal(route('/fields/cs/ai').apiPath, '/api/v1/specializations?field=cs');
  assert.equal(route('/fields/cs/ai/algo').apiPath, '/api/v1/subjects?field=cs&specialization=ai');
  assert.equal(route('/exams/'+id).apiPath, '/api/v1/exams/'+id);
  assert.equal(buildSocialMetadata(route('/fields/cs/ai'), [{slug:'ai', name:'AI', field:{slug:'other'}}]),null);
  assert.match(buildSocialMetadata(route('/fields/cs/ai'), [{slug:'ai', name:'AI', field:{slug:'cs'}}]).title,/AI/);
});
test('published exam data only; no private identifiers or signed URLs in tags', () => {
  const r = route('/exams/'+id);
  assert.match(buildSocialMetadata(r, exam).description,/Algorithms/);
  for (const e of [{...exam,status:'DRAFT'}, {...exam,id:'wrong'}, {...exam,files:[]}, null]) {
    assert.equal(buildSocialMetadata(r,e), null);
  }
  assert.doesNotMatch(renderSocialTags(buildSocialMetadata(r,exam)),/PRIVATE-KEY|private\.example/);
});
test('attribute escaping and image dimensions', () => {
  const markup = renderSocialTags(buildSocialMetadata(route('/exams/'+id),
    {...exam,title:'"><script>alert(1)</script>&',description:"It's <a>"}));
  assert.doesNotMatch(markup,/<script>|<a>/);
  assert.match(markup,/&quot;&gt;&lt;script&gt;/);
  assert.match(markup,/og:image:width" content="1200"/);
  assert.match(markup,/twitter:card" content="summary_large_image"/);
});
test('loader respects proxy boundary, isolates cache and expires it', async () => {
  let time=0, count=0;
  const load = createMetadataLoader({now:()=>time,fetchImpl:async (url, options)=>{
    count++;
    assert.equal(url.href,origin+'/api/v1/exams/'+id);
    assert.equal(options.method,'GET'); assert.equal(options.redirect,'manual');
    assert.deepEqual(options.headers,{accept:'application/json','x-phd-proxy-secret':secret,'x-phd-client-ip':'192.0.2.1'});
    return json(exam);
  }});
  const r = route('/exams/'+id);
  const request=req(r.path,{cookie:'test',authorization:'test','x-phd-proxy-secret':'forged'});
  assert.equal(await load(r,request,{},origin),null);
  assert.equal(count,0);
  const meta = await load(r,request,{PROXY_SHARED_SECRET:secret},origin);
  assert.match(meta.title,/Algorithms/);
  await load(r,request,{PROXY_SHARED_SECRET:secret},origin);
  assert.equal(count,1);
  time=60_001;
  await load(r,request,{PROXY_SHARED_SECRET:secret},origin);
  assert.equal(count,2);
});
test('unavailable, invalid, oversized and redirected responses fail open', async () => {
  const r=route('/fields/cs'), request=req(r.path), env={PROXY_SHARED_SECRET:secret};
  const cases=[()=>new Response('',{status:503}),()=>new Response('',{status:302}),
    ()=>new Response('bad',{headers:{'content-type':'application/json'}}),
    ()=>new Response('[]',{headers:{'content-type':'application/json','content-length':'1048577'}}),
    ()=>{throw new Error('network')}];
  for (const fetchImpl of cases) assert.equal(await createMetadataLoader({fetchImpl})(r,request,env,origin),null);
});
test('loader aborts slow metadata reads', async () => {
  const load = createMetadataLoader({timeoutMs:15,fetchImpl:async (_, {signal}) =>
    new Promise((resolve,reject)=> signal.addEventListener('abort',()=>reject(new Error('timeout')), {once:true}))});
  assert.equal(await load(route('/fields/cs'),req('/fields/cs'),{PROXY_SHARED_SECRET:secret},origin), null);
});
test('conditional request only stripped for eligible public HTML navigation', () => {
  const headers={'if-none-match':'abc',range:'bytes=0-5'};
  for (const p of ['/admin','/assets/test.js','/exams?page=2','/sitemap.xml']) {
    const r=req(p,headers); assert.equal(socialAssetRequest(r),r);
  }
  const r=req('/exams',headers);
  assert.equal(socialAssetRequest(r).headers.get('if-none-match'),null);
  assert.equal(socialAssetRequest(r).headers.get('range'),null);
  assert.equal(r.headers.get('if-none-match'),'abc');
});
test('HTML rewriter receives only eligible HTML; security headers stay unchanged', async () => {
  const old = globalThis.HTMLRewriter;
  let added='';
  globalThis.HTMLRewriter = class {
    on(selector,handler) { assert.equal(selector,'head'); this.handler=handler; return this; }
    transform(response) {
      this.handler.element({append(markup,options){assert.equal(options.html,true);added=markup;}});
      return response;
    }
  };
  try {
    const csp="default-src 'self'; script-src 'self' 'sha256-TEST'";
    const response=()=>new Response('<html><head></head></html>',{headers:{'content-type':'text/html',
      'Content-Security-Policy':csp,etag:'abc','content-length':'26'}});
    const out=await addSocialMetadata(req('/'),response(),{},origin);
    assert.match(added,/og:title/);
    assert.equal(out.headers.get('content-security-policy'),csp);
    assert.equal(out.headers.get('etag'),null);assert.equal(out.headers.get('cache-control'),'no-store');
    for (const p of ['/admin','/api/v1/health','/exams?page=2','/unknown']) {
      const r=response(); assert.equal(await addSocialMetadata(req(p),r,{},origin),r);
    }
    const privateResponse=new Response('private',{headers:{'content-type':'text/html','x-robots-tag':'noindex, follow'}});
    assert.equal(await addSocialMetadata(req('/'),privateResponse,{},origin),privateResponse);
    const fallback=response();assert.equal(await addSocialMetadata(req('/fields/cs'),fallback,{},origin,async()=>null),fallback);
  } finally {globalThis.HTMLRewriter=old;}
});
