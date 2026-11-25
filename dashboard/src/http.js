// Shared by the Cloudflare worker and the local dev server, so both serve the
// dashboard with the same files, headers and write protection.

// Dashboard page files, by URL path → [file relative to dashboard/src, content type].
// The online worker serves these only to signed-in users.
export const UI_FILES = {
  '/': ['ui/index.html', 'text/html; charset=utf-8'],
  '/app.js': ['ui/app.js', 'text/javascript; charset=utf-8'],
  '/app.css': ['ui/app.css', 'text/css; charset=utf-8'],
  '/schema.js': ['schema.js', 'text/javascript; charset=utf-8'],
};

// The sign-in page and its assets, served to everyone.
export const PUBLIC_FILES = {
  '/login': ['ui/login.html', 'text/html; charset=utf-8'],
  '/login.css': ['ui/login.css', 'text/css; charset=utf-8'],
  '/login.js': ['ui/login.js', 'text/javascript; charset=utf-8'],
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
  // Not "no-referrer": with it, browsers send `Origin: null` on form posts, and
  // the same-origin checks below would refuse the sign-in form.
  headers.set('referrer-policy', 'same-origin');
  headers.set('x-frame-options', 'DENY');
  headers.set('cross-origin-opener-policy', 'same-origin');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export function uiResponse(body, type, init = {}) {
  return withSecurityHeaders(new Response(body, { status: init.status ?? 200, headers: { 'content-type': type, 'cache-control': 'no-store', ...init.headers } }));
}

export function redirect(location, headers = {}) {
  return withSecurityHeaders(new Response(null, { status: 303, headers: { location, 'cache-control': 'no-store', ...headers } }));
}

// Sign-in and sign-out forms post from the dashboard's own pages only. The
// browser says so with the Origin header, or with Sec-Fetch-Site, which pages
// on other sites cannot set either.
export function isSameOrigin(request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== 'null') return origin === new URL(request.url).origin;
  return request.headers.get('sec-fetch-site') === 'same-origin';
}

// Writes must come from the dashboard page itself: same origin, plus a custom
// header that a cross-site form or image request cannot send.
export function isTrustedWrite(request) {
  if (request.method === 'GET' || request.method === 'HEAD') return true;
  return isSameOrigin(request) && request.headers.get('x-orbita-dashboard') === '1';
}
