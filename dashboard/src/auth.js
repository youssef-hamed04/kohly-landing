// Email + password sign-in for the dashboard worker.
//
// Users live in the USERS secret as JSON: { "<email>": { salt, hash, iterations } }
// (salt and hash in base64), written by `node users.mjs`. Passwords are never
// stored, only PBKDF2-SHA256 hashes. A signed-in browser holds a session cookie
// signed with the SESSION_SECRET secret; it is tied to the user's current
// password hash, so changing a password or removing a user ends their sessions.

export const COOKIE = '__Host-orbita_session';
const SESSION_SECONDS = 7 * 24 * 60 * 60;
const encoder = new TextEncoder();

const b64 = {
  encode: (bytes) => btoa(String.fromCharCode(...bytes)),
  decode: (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)),
  url: (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  fromUrl: (text) => b64.decode(text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4)),
};

function sameBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function hashPassword(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

export function readUsers(env) {
  try { return JSON.parse(env.USERS || '{}'); } catch { return {}; }
}

// Used when the email is unknown, so a wrong email takes as long as a wrong password.
const DUMMY = { salt: 'AAAAAAAAAAAAAAAAAAAAAA==', hash: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', iterations: 100000 };

export async function checkPassword(env, email, password) {
  const user = readUsers(env)[email];
  const record = user ?? DUMMY;
  const derived = await hashPassword(password, b64.decode(record.salt), record.iterations);
  return Boolean(user) && sameBytes(derived, b64.decode(record.hash));
}

async function hmac(env, data) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(data)));
}

// Changes whenever the user's password hash changes.
const keyId = (user) => user.hash.slice(0, 16);

export async function createSession(env, email) {
  const user = readUsers(env)[email];
  const payload = b64.url(encoder.encode(JSON.stringify({ e: email, x: Math.floor(Date.now() / 1000) + SESSION_SECONDS, k: keyId(user) })));
  const signature = b64.url(await hmac(env, payload));
  return `${COOKIE}=${payload}.${signature}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; Secure; SameSite=Strict`;
}

export const clearSession = () => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

// Returns the signed-in email, or null.
export async function sessionUser(request, env) {
  if (!env.SESSION_SECRET) return null;
  const cookie = (request.headers.get('cookie') || '').split(/;\s*/).find((part) => part.startsWith(`${COOKIE}=`));
  if (!cookie) return null;
  const [payload, signature] = cookie.slice(COOKIE.length + 1).split('.');
  if (!payload || !signature) return null;
  try {
    if (!sameBytes(b64.fromUrl(signature), await hmac(env, payload))) return null;
    const { e: email, x: expires, k: key } = JSON.parse(new TextDecoder().decode(b64.fromUrl(payload)));
    const user = readUsers(env)[email];
    if (!user || keyId(user) !== key || expires < Date.now() / 1000) return null;
    return email;
  } catch {
    return null;
  }
}

// Allows a few attempts per minute for each address and each email.
export async function allowAttempt(env, ip, email) {
  if (!env.LOGIN_LIMIT) return true;
  const results = await Promise.all([
    env.LOGIN_LIMIT.limit({ key: `ip:${ip}` }),
    env.LOGIN_LIMIT.limit({ key: `email:${email}` }),
  ]);
  return results.every((result) => result.success);
}

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Fills the login page template; values are escaped.
export function loginPage(template, { email = '', error = '' } = {}) {
  return template
    .replace('{{email}}', escapeHtml(email))
    .replace('{{error}}', escapeHtml(error))
    .replace('{{error_hidden}}', error ? '' : ' hidden');
}
