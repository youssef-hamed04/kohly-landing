// Cloudflare Worker for the dashboard. Cloudflare Access sits in front of the
// whole workers.dev address: visitors sign in with an emailed one-time code,
// and only the emails allowed in the Access policy get through.
import { handleApi, json } from './api.js';
import { GitHubStore } from './store-github.js';
import { UI_FILES, uiResponse, withSecurityHeaders, isTrustedWrite } from './http.js';
import { ui } from './ui-bundle.js';

const forbidden = () => withSecurityHeaders(new Response('Sign-in required.', { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8' } }));

export default {
  async fetch(request, env, ctx) {
    // ctx.access is only present when Cloudflare Access authenticated this request.
    if (!ctx.access) return forbidden();
    // Reject requests authenticated for a different Access application.
    if (!env.POLICY_AUD || ![].concat(ctx.access.aud).includes(env.POLICY_AUD)) return forbidden();

    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/')) {
      if (!isTrustedWrite(request)) return withSecurityHeaders(json(403, { error: 'forbidden', message: 'طلب غير مسموح.' }));
      if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) {
        return withSecurityHeaders(json(500, { error: 'setup', message: 'اللوحة غير مكتملة الإعداد: رمز GitHub غير مضاف إلى Cloudflare.' }));
      }
      const identity = await ctx.access.getIdentity().catch(() => null);
      return withSecurityHeaders(await handleApi(request, { store: new GitHubStore(env), user: identity?.email ?? '' }));
    }
    if (UI_FILES[pathname] && request.method === 'GET') return uiResponse(ui[pathname], UI_FILES[pathname][1]);
    return withSecurityHeaders(new Response('Not found', { status: 404 }));
  },
};
