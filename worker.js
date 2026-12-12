// Cloudflare Worker serving the Sharke static site from Workers static assets
// (dist/, uploaded by `wrangler deploy`). The Worker runs first so it can keep
// the SPA fallback, content types, and cache/security headers below.
const DEPLOY_VERSION = '2026-07-23.7';

const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.xml': 'application/xml; charset=utf-8',
};

function contentType(pathname) {
  const dot = pathname.lastIndexOf('.');
  return dot === -1 ? 'application/octet-stream' : CONTENT_TYPES[pathname.slice(dot)] || 'application/octet-stream';
}

function objectPath(pathname) {
  if (pathname === '/' || !pathname.includes('.')) return '/index.html';
  return pathname;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = objectPath(url.pathname);
    // html_handling is "none" in wrangler.jsonc, so /index.html is served as-is.
    const upstream = await env.ASSETS.fetch(new Request(`https://assets.local${path}`));

    if (!upstream.ok && path !== '/index.html') {
      return new Response('Not found', { status: 404 });
    }

    const headers = new Headers(upstream.headers);
    headers.set('content-type', contentType(path));
    headers.set('x-shark-deploy', DEPLOY_VERSION);
    headers.set('x-content-type-options', 'nosniff');
    headers.set('referrer-policy', 'strict-origin-when-cross-origin');
    headers.set(
      'cache-control',
      path === '/index.html' ? 'public, max-age=0, must-revalidate' : 'public, max-age=31536000, immutable',
    );

    return new Response(upstream.body, {
      status: upstream.status,
      headers,
    });
  },
};
