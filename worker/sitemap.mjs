const SITE = 'https://phdalgeria.space';
const MAX_URLS = 10_000;
const STATIC_PATHS = new Set(['/', '/about', '/exams', '/fields', '/universities']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function validPath(path) {
  if (typeof path !== 'string') return false;
  if (STATIC_PATHS.has(path)) return true;
  const parts = path.split('/');
  if (parts[0] !== '') return false;
  if (parts[1] === 'exams') return parts.length === 3 && UUID.test(parts[2]);
  return parts[1] === 'fields' && parts.length >= 3 && parts.length <= 5 &&
    parts.slice(2).every(slug => slug.length <= 100 && SLUG.test(slug));
}

function escapeXml(value) {
  return value.replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[ch]);
}

export function buildSitemap(payload) {
  if (!Array.isArray(payload?.paths) || payload.paths.length > MAX_URLS ||
      payload.paths.some(p => !validPath(p))) {
    throw new Error('Invalid sitemap payload');
  }
  const paths = [...new Set(payload.paths)].sort();
  if ([...STATIC_PATHS].some(path => !paths.includes(path))) {
    throw new Error('Incomplete sitemap payload');
  }
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.map(path => '  <url><loc>' + escapeXml(SITE + path) + '</loc></url>').join('\n') +
    '\n</urlset>\n';
}

export async function sitemapResponse(upstream, method) {
  const contentType = upstream.headers.get('content-type') ?? '';
  if (upstream.status !== 200 || !contentType.toLowerCase().includes('application/json')) {
    throw new Error('Sitemap upstream unavailable');
  }
  const xml = buildSitemap(await upstream.json());
  return new Response(method === 'HEAD' ? null : xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
