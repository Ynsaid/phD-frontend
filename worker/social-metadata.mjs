import { examDisplay } from '../src/lib/exam-display.mjs'
const SITE = 'https://phdalgeria.space';
const BRAND = 'PhD.dz';
const IMAGE = SITE + '/og-image-v1.jpg';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TRACKING = new Set(['fbclid','gclid','dclid','msclkid','ttclid','igshid',
  'gbraid','wbraid','_gl','mc_cid','mc_eid']);
export const SOCIAL_ROUTES = ['/', '/exams', '/exams/*', '/fields', '/fields/*',
  '/universities', '/universities/', '/about', '/about/'];
const STATIC = new Map([
  ['/', ['مواضيع مسابقات الدكتوراه في الجزائر', 'مكتبة مواضيع مسابقات الدكتوراه في الجامعات الجزائرية. تصفح الاختبارات حسب التخصص والمادة والسنة الجامعية.']],
  ['/exams', ['مواضيع الدكتوراه السابقة', 'ابحث عن مواضيع مسابقات الدكتوراه حسب الجامعة والتخصص والمادة والسنة الجامعية.']],
  ['/fields', ['ميادين وتخصصات الدكتوراه', 'تصفح ميادين الدكتوراه في الجزائر والتخصصات والمواد المرتبطة بها.']],
  ['/universities', ['الجامعات الجزائرية', 'تصفح الجامعات الجزائرية وابحث عن مواضيع مسابقات الدكتوراه المرتبطة بها.']],
  ['/about', ['عن مكتبة مواضيع الدكتوراه', 'تعرف على مكتبة مواضيع الدكتوراه في الجزائر وهدفها في تسهيل الوصول إلى الاختبارات السابقة.']],
]);

export function resolveSocialRoute(value) {
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.origin !== SITE || url.username || url.password || url.hash || url.pathname.includes('//')) return null;
  const path = url.pathname.replace(/\/+$/, '') || '/';
  // Do not assign an unfiltered preview URL to a filtered/paginated page.
  const params = new URLSearchParams(url.search);
  for (const key of [...params.keys()]) {
    const lower = key.toLowerCase();
    if (lower.startsWith('utm_') || TRACKING.has(lower)) params.delete(key);
  }
  if (path === '/exams') {
    if (params.getAll('page').length === 1 && params.get('page') === '1') params.delete('page');
    if (params.getAll('sort').length === 1 && params.get('sort') === 'year') params.delete('sort');
  }
  if (params.size) return null;
  if (STATIC.has(path)) return { kind: 'static', path };
  const parts = path.split('/');
  if (parts[1] === 'exams' && parts.length === 3 && UUID.test(parts[2])) {
    return { kind: 'exam', path, id: parts[2], apiPath: '/api/v1/exams/' + parts[2] };
  }
  if (parts[1] !== 'fields' || parts.length < 3 || parts.length > 5 ||
      !parts.slice(2).every(p => p.length <= 100 && SLUG.test(p))) return null;
  const [, , field, spec, subject] = parts;
  if (!spec) return { kind: 'field', path, slug: field, apiPath: '/api/v1/fields' };
  if (!subject) return { kind: 'specialization', path, field, slug: spec,
    apiPath: '/api/v1/specializations?' + new URLSearchParams({ field }) };
  return { kind: 'subject', path, slug: subject,
    apiPath: '/api/v1/subjects?' + new URLSearchParams({ field, specialization: spec }) };
}

function clean(value, limit) {
  if (typeof value !== 'string') return '';
  const text = value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  const points = [...text.slice(0, 4096)];
  return points.length > limit ? points.slice(0, limit - 1).join('') + '…' : text;
}
function name(entity) {
  return clean(entity?.nameAr, 100) || clean(entity?.name, 100) || clean(entity?.nameEn, 100);
}
function result(route, title, description) {
  if (!title || !description) return null;
  return { title: clean(title, 110) + ' | ' + BRAND,
    description: clean(description, 200), url: SITE + route.path };
}

export function buildSocialMetadata(route, data) {
  if (!route) return null;
  if (route.kind === 'static') {
    const copy = STATIC.get(route.path);
    return copy ? result(route, copy[0], copy[1]) : null;
  }
  if (route.kind === 'exam') {
    if (typeof data?.id !== 'string' || data.id.toLowerCase() !== route.id.toLowerCase() ||
        (data.status !== undefined && data.status !== 'PUBLISHED') ||
        !Array.isArray(data.files) || !data.files.some(file => file?.kind === 'EXAM')) return null;
    const display = examDisplay(data, 'ar');
    const title = clean(display.fullTitle, 110);
    const details = [name(data.subject), name(data.university), clean(data.academicYear, 20)].filter(Boolean);
    const fallback = ['موضوع مسابقة الدكتوراه', ...details].join(' · ') + ' — تصفح ملف الاختبار.';
    return result(route, title, clean(display.description, 200) || fallback);
  }
  if (!Array.isArray(data)) return null;
  const entity = data.find(item => item?.slug === route.slug &&
    (route.kind !== 'specialization' || item?.field?.slug === route.field));
  if (!entity) return null;
  const title = name(entity);
  if (!title) return null;
  return result(route, title,
    clean(entity.description, 200) || 'تصفح مواضيع مسابقات الدكتوراه المرتبطة بـ ' + title + ' في الجزائر.');
}

async function readBoundedJson(response) {
  const max = 1024 * 1024;
  const length = Number(response.headers.get('content-length'));
  if (length > max || !response.body) throw new Error('Metadata response too large or empty');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let received = 0, text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > max) {
        await reader.cancel();
        throw new Error('Metadata response too large');
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return JSON.parse(text);
  } finally { reader.releaseLock(); }
}

export function createMetadataLoader({ fetchImpl = (...args) => fetch(...args),
  now = Date.now, timeoutMs = 2000, capacity = 128 } = {}) {
  const cache = new Map();
  function put(key, value, ttl) {
    if (cache.size >= capacity) cache.delete(cache.keys().next().value);
    cache.set(key, { value, until: now() + ttl });
  }
  return async function load(route, request, env, apiOrigin) {
    if (route.kind === 'static') return buildSocialMetadata(route);
    const key = route.path;
    const cached = cache.get(key);
    if (cached && cached.until > now()) return cached.value;
    if (cached) cache.delete(key);

    // Match the existing trusted proxy contract. Never forward browser cookies,
    // authorization, arbitrary URLs or caller-supplied proxy headers.
    const secret = env.PROXY_SHARED_SECRET;
    const ip = request.headers.get('CF-Connecting-IP');
    if (typeof secret !== 'string' || !/^[a-f0-9]{64}$/.test(secret) || !ip) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const endpoint = new URL(route.apiPath, apiOrigin);
      if (endpoint.origin !== new URL(apiOrigin).origin) return null;
      const response = await fetchImpl(endpoint, {
        method: 'GET',
        headers: { accept: 'application/json', 'x-phd-proxy-secret': secret, 'x-phd-client-ip': ip },
        redirect: 'manual', cache: 'no-store', signal: controller.signal,
      });
      if (response.status === 404) { put(key, null, 15_000); return null; }
      if (response.status !== 200 ||
          !response.headers.get('content-type')?.toLowerCase().includes('application/json')) return null;
      const parsed = await readBoundedJson(response);
      const metadata = buildSocialMetadata(route, parsed);
      put(key, metadata, metadata ? 60_000 : 15_000);
      return metadata;
    } catch { return null; }
    finally { clearTimeout(timer); }
  };
}
const loadMetadata = createMetadataLoader();

function escapeAttr(value) {
  return String(value).replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

export function renderSocialTags(meta) {
  const og = {
    'og:title': meta.title, 'og:description': meta.description, 'og:url': meta.url,
    'og:type': 'website', 'og:site_name': BRAND, 'og:locale': 'ar_DZ',
    'og:image': IMAGE, 'og:image:secure_url': IMAGE, 'og:image:type': 'image/png',
    'og:image:width': '1200', 'og:image:height': '630',
    'og:image:alt': 'PhD.dz — مواضيع مسابقات الدكتوراه في الجزائر',
  };
  const twitter = {
    'twitter:card': 'summary_large_image', 'twitter:title': meta.title,
    'twitter:description': meta.description, 'twitter:image': IMAGE,
    'twitter:image:alt': 'PhD.dz — مواضيع مسابقات الدكتوراه في الجزائر',
  };
  return [...Object.entries(og).map(([key, value]) =>
    '<meta property="' + key + '" content="' + escapeAttr(value) + '">'),
    ...Object.entries(twitter).map(([key, value]) =>
    '<meta name="' + key + '" content="' + escapeAttr(value) + '">')].join('\n') + '\n';
}

export function socialAssetRequest(request) {
  if (request.method !== 'GET' || !resolveSocialRoute(request.url)) return request;
  // Asset shell conditionals must not return 304/partial HTML before metadata is added.
  const headers = new Headers(request.headers);
  for (const name of ['if-none-match','if-modified-since','if-match','if-unmodified-since','range','if-range']) {
    headers.delete(name);
  }
  return new Request(request, { headers });
}

export async function addSocialMetadata(request, response, env, apiOrigin, loader = loadMetadata) {
  if (request.method !== 'GET' || response.status !== 200 ||
      !response.headers.get('content-type')?.toLowerCase().includes('text/html') ||
      !response.body || /(?:^|[\s,])noindex(?:$|[\s,])/i.test(response.headers.get('x-robots-tag') ?? '')) {
    return response;
  }
  const route = resolveSocialRoute(request.url);
  if (!route) return response;
  const meta = await loader(route, request, env, apiOrigin);
  if (!meta) return response;
  const headers = new Headers(response.headers);
  for (const name of ['etag','last-modified','content-length','content-range','accept-ranges']) {
    headers.delete(name);
  }
  headers.set('Cache-Control', 'no-store');
  // Security headers and the original HTML/inline initialization script are retained.
  const input = new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  return new HTMLRewriter().on('head', {
    element(element) {
  const heroPreload = route.path === '/'
    ? '<link rel="preload" as="image" href="/hero/img1.webp" type="image/webp" fetchpriority="high">'
    : '';

  element.append(
    heroPreload + renderSocialTags(meta),
    { html: true }
  );
},
  }).transform(input);
}
