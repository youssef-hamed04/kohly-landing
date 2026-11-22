// Shared by the Cloudflare worker and the local dev server, so both serve the
// dashboard with the same files, headers and write protection.

// Dashboard page files, by URL path → [file relative to dashboard/src, content type].
export const UI_FILES = {
  '/': ['ui/index.html', 'text/html; charset=utf-8'],
  '/app.js': ['ui/app.js', 'text/javascript; charset=utf-8'],
  '/app.css': ['ui/app.css', 'text/css; charset=utf-8'],
  '/schema.js': ['schema.js', 'text/javascript; charset=utf-8'],
};

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  // Saved images are previewed from the repository; new ones from local blob URLs.
  "img-src 'self' https://raw.githubusercontent.com blob: data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  headers.set('content-security-policy', CSP);
  headers.set('x-content-type-options', 'nosniff');
  headers.set('referrer-policy', 'no-referrer');
  headers.set('x-frame-options', 'DENY');
  headers.set('cross-origin-opener-policy', 'same-origin');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export function uiResponse(body, type) {
  return withSecurityHeaders(new Response(body, { headers: { 'content-type': type, 'cache-control': 'no-cache' } }));
}

// Writes must come from the dashboard page itself: same origin, plus a custom
// header that a cross-site form or image request cannot send.
export function isTrustedWrite(request) {
  if (request.method === 'GET' || request.method === 'HEAD') return true;
  const origin = request.headers.get('origin');
  return origin === new URL(request.url).origin && request.headers.get('x-orbita-dashboard') === '1';
}
