import { addSocialMetadata, socialAssetRequest } from './social-metadata.mjs';

import { sitemapResponse } from './sitemap.mjs';

const PUBLIC_ORIGIN = 'https://phdalgeria.space';
// Only the Worker configuration may select the host receiving credentials.
function apiOrigin(value) {
  if (typeof value !== 'string') return null;
  try {
    const { origin, protocol } = new URL(value);
    if (protocol !== 'https:' || origin === PUBLIC_ORIGIN) return null;
    return value === origin || value === origin + '/' ? origin : null;
  } catch {
    return null;
  }
}

const METHODS = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);
const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const REQUEST_HEADERS = [
  'accept',
  'content-type',
  'cookie',
  'origin',
  'referer',
  'sec-fetch-site',
  'sec-fetch-mode',
  'sec-fetch-dest',
];

function jsonError(status, message) {
  return Response.json(
    { statusCode: status, message },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex',
        'X-Content-Type-Options': 'nosniff',
      },
    },
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const backend = apiOrigin(env.API_ORIGIN);
    const isSitemap = url.pathname === '/sitemap.xml';
    if (isSitemap && request.method !== 'GET' && request.method !== 'HEAD') {
      return jsonError(405, 'Method not allowed');
    }

    if (!isSitemap && url.pathname !== '/api' && !url.pathname.startsWith('/api/')) {
      const assetResponse = await env.ASSETS.fetch(socialAssetRequest(request));
      if (!/^\/admin(?:\/|$)/i.test(url.pathname)) {
        return backend ? addSocialMetadata(request, assetResponse, env, backend) : assetResponse;
      }
      const headers = new Headers(assetResponse.headers);
      headers.set('X-Robots-Tag', 'noindex, follow');
      return new Response(assetResponse.body, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers,
      });
    }

    if (!isSitemap && url.pathname !== '/api/v1' && !url.pathname.startsWith('/api/v1/')) {
      return jsonError(404, 'API route not found');
    }

    if (url.origin !== PUBLIC_ORIGIN) {
      return jsonError(403, 'Unknown origin');
    }

    if (!METHODS.has(request.method)) {
      return jsonError(405, 'Method not allowed');
    }

    const origin = request.headers.get('origin');
    if ((origin !== null && origin !== PUBLIC_ORIGIN) ||
        (!READ_METHODS.has(request.method) && origin !== PUBLIC_ORIGIN)) {
      return jsonError(403, 'Invalid request origin');
    }

    if (!backend) return jsonError(503, 'API temporarily unavailable');
    const upstream = new URL(backend);
    upstream.pathname = isSitemap ? '/api/v1/sitemap/urls' : url.pathname;
    upstream.search = isSitemap ? '' : url.search;

    const headers = new Headers();
    for (const name of REQUEST_HEADERS) {
      const value = request.headers.get(name);
      if (value !== null) headers.set(name, value);
    }

    // The credential is a Worker secret, not a Vite/browser variable.
    // Always construct these headers here; never copy them from the caller.
    const proxySecret = env.PROXY_SHARED_SECRET;
    const clientIp = request.headers.get('CF-Connecting-IP');
    if (typeof proxySecret !== 'string' || !/^[a-f0-9]{64}$/.test(proxySecret) ||
        !clientIp) {
      return jsonError(503, 'API temporarily unavailable');
    }

    if (isSitemap) {
      // Sitemap is public and must never forward browser cookies or identity headers.
      for (const name of [...headers.keys()]) headers.delete(name);
      headers.set('accept', 'application/json');
    }

    headers.set('x-phd-proxy-secret', proxySecret);
    headers.set('x-phd-client-ip', clientIp);

    try {
      const response = await fetch(upstream, {
        method: isSitemap ? 'GET' : request.method,
        headers,
        body: request.method === 'GET' || request.method === 'HEAD'
          ? undefined
          : request.body,
        redirect: 'manual',
        cache: 'no-store',
      });

      if (isSitemap) return await sitemapResponse(response, request.method);

      if (response.status >= 300 && response.status < 400) {
        return jsonError(502, 'Unexpected API redirect');
      }

      const type = response.headers.get('content-type') ?? '';
      if (
        request.method !== 'HEAD' &&
        response.status !== 204 &&
        !type.toLowerCase().includes('application/json')
      ) {
        return jsonError(503, 'API temporarily unavailable');
      }

      // Keep Set-Cookie and the backend's other response headers intact.
      const responseHeaders = new Headers(response.headers);
      responseHeaders.set('Cache-Control', 'no-store');
      responseHeaders.set('X-Robots-Tag', 'noindex');
      responseHeaders.delete('x-phd-proxy-secret');
      responseHeaders.delete('x-phd-client-ip');
      return new Response(response.body, {
        status: response.status,
        headers: responseHeaders,
      });
    } catch {
      // Do not expose internal transport errors or retry mutations.
      return jsonError(503, 'API temporarily unavailable');
    }
  },
};
