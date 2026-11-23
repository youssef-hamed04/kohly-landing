// Cloudflare Worker for the dashboard. Everything except the sign-in page
// requires a session from signing in with an email and password (see auth.js).
import { handleApi, json } from './api.js';
import { GitHubStore } from './store-github.js';
import { UI_FILES, PUBLIC_FILES, uiResponse, redirect, withSecurityHeaders, isTrustedWrite, isSameOrigin } from './http.js';
import { allowAttempt, checkPassword, clearSession, createSession, loginPage, sessionUser } from './auth.js';
import { ui } from './ui-bundle.js';

const html = PUBLIC_FILES['/login'][1];
const showLogin = (fields, status = 200) => uiResponse(loginPage(ui['/login'], fields), html, { status });

async function login(request, env) {
  if (!isSameOrigin(request)) return showLogin({ error: 'طلب غير مسموح. افتح صفحة الدخول وحاول مرة أخرى.' }, 403);
  let form;
  try { form = await request.formData(); } catch { return showLogin({ error: 'تعذّرت قراءة البيانات. حاول مرة أخرى.' }, 400); }
  const email = String(form.get('email') || '').trim().toLowerCase().slice(0, 200);
  const password = String(form.get('password') || '').slice(0, 200);
  if (!email || !password) return showLogin({ email, error: 'اكتب البريد الإلكتروني وكلمة المرور.' }, 400);
  if (!await allowAttempt(env, request.headers.get('cf-connecting-ip') || 'unknown', email)) {
    return showLogin({ email, error: 'محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى.' }, 429);
  }
  if (!await checkPassword(env, email, password)) {
    return showLogin({ email, error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' }, 401);
  }
  return redirect('/', { 'set-cookie': await createSession(env, email) });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!env.SESSION_SECRET || !env.USERS) {
      return withSecurityHeaders(new Response('Dashboard not set up yet: add users with `node users.mjs add`.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } }));
    }

    if (pathname === '/login') {
      if (request.method === 'POST') return login(request, env);
      if (await sessionUser(request, env)) return redirect('/');
      return showLogin({});
    }
    if (PUBLIC_FILES[pathname] && request.method === 'GET') return uiResponse(ui[pathname], PUBLIC_FILES[pathname][1]);
    if (pathname === '/logout' && request.method === 'POST' && isSameOrigin(request)) {
      return redirect('/login', { 'set-cookie': clearSession() });
    }

    const user = await sessionUser(request, env);
    if (pathname.startsWith('/api/')) {
      if (!user) return withSecurityHeaders(json(401, { error: 'signed_out', message: 'انتهت الجلسة. سجّل الدخول من جديد.' }));
      if (!isTrustedWrite(request)) return withSecurityHeaders(json(403, { error: 'forbidden', message: 'طلب غير مسموح.' }));
      if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) {
        return withSecurityHeaders(json(500, { error: 'setup', message: 'اللوحة غير مكتملة الإعداد: رمز GitHub غير مضاف إلى Cloudflare.' }));
      }
      return withSecurityHeaders(await handleApi(request, { store: new GitHubStore(env), user }));
    }
    if (!user) return redirect('/login');
    if (UI_FILES[pathname] && request.method === 'GET') return uiResponse(ui[pathname], UI_FILES[pathname][1]);
    return withSecurityHeaders(new Response('Not found', { status: 404 }));
  },
};
