// The dashboard API, independent of where content is stored. The Cloudflare
// worker uses it with GitHubStore; the local dev server with FileStore.
//
//   GET /api/content  → current content, file versions and icon SVGs
//   PUT /api/content  → save changed files and new uploads in one commit
//   GET /api/deploy   → status of the latest site deployment
//
// A store implements:
//   read(names)               → { head, assetBase, files: { name: { sha, text } } }
//   write(writes, { message }) → { head, shas: { path: sha } }, or throws ConflictError
//   deployStatus()            → { status, conclusion, url, sha, updated_at }
import { validateContent } from '../../scripts/validate.mjs';
import { icons } from '../../scripts/icons.mjs';

export const FILES = ['settings', 'page', 'services', 'projects'];
export const contentPath = (name) => `content/${name}.json`;

export class ConflictError extends Error {}

const UPLOAD_PATH = /^assets\/uploads\/[a-z0-9][a-z0-9-]{0,80}\.(png|jpg|jpeg|webp|gif|svg)$/;
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;
const MAX_UPLOADS = 10;
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const MAX_SVG_BYTES = 512 * 1024;

export function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export async function handleApi(request, { store, user = '' }) {
  const { pathname } = new URL(request.url);
  try {
    if (pathname === '/api/content' && request.method === 'GET') return await getContent(store, user);
    if (pathname === '/api/content' && request.method === 'PUT') return await putContent(request, store);
    if (pathname === '/api/deploy' && request.method === 'GET') return json(200, await store.deployStatus());
    return json(404, { error: 'not_found', message: 'العنوان غير موجود.' });
  } catch (error) {
    if (error instanceof ConflictError) return conflict([]);
    console.error('Dashboard API error:', error);
    return json(502, { error: 'storage', message: 'تعذّر الاتصال بمخزن المحتوى. حاول مرة أخرى بعد قليل.' });
  }
}

async function getContent(store, user) {
  const snapshot = await store.read(FILES);
  const files = {};
  for (const name of FILES) {
    files[name] = { sha: snapshot.files[name].sha, data: JSON.parse(snapshot.files[name].text) };
  }
  return json(200, { user, head: snapshot.head, assetBase: snapshot.assetBase, siteUrl: files.settings.data.site_url, files, icons });
}

const badRequest = (message) => json(400, { error: 'bad_request', message });
const conflict = (names) => json(409, {
  error: 'conflict',
  files: names,
  message: 'تم حفظ تعديلات أخرى على نفس المحتوى من مكان آخر بعد ما فتحت اللوحة. انسخ تعديلاتك ثم أعد تحميل الصفحة.',
});

async function putContent(request, store) {
  let body;
  try { body = await request.json(); } catch { return badRequest('الطلب ليس JSON صالحًا.'); }
  if (!body || typeof body !== 'object' || !body.files || typeof body.files !== 'object' || Array.isArray(body.files)) {
    return badRequest('الطلب يجب أن يحتوي files.');
  }
  const changed = Object.keys(body.files);
  for (const name of changed) {
    const file = body.files[name];
    if (!FILES.includes(name)) return badRequest(`ملف غير معروف: ${name}`);
    if (!file || typeof file.sha !== 'string' || !('data' in file)) return badRequest(`الملف ${name} يحتاج sha وdata.`);
  }
  const uploads = body.uploads ?? [];
  if (!Array.isArray(uploads) || uploads.length > MAX_UPLOADS) return badRequest(`يمكن رفع ${MAX_UPLOADS} ملفات كحد أقصى في الحفظ الواحد.`);
  const uploadError = uploads.map(checkUpload).find(Boolean);
  if (uploadError) return json(422, { error: 'invalid', message: uploadError });

  // Reject the save if any file being saved changed since the editor loaded it.
  const current = await store.read(FILES);
  const stale = changed.filter((name) => current.files[name].sha !== body.files[name].sha);
  if (stale.length) return conflict(stale);

  // Validate the whole site as it will be after this save, with the same rules as the build.
  const content = {};
  for (const name of FILES) content[name] = changed.includes(name) ? body.files[name].data : JSON.parse(current.files[name].text);
  try { validateContent(content, icons); } catch (error) {
    return json(422, { error: 'invalid', message: `لم يتم الحفظ: ${error.message}` });
  }

  const writes = [];
  for (const name of changed) {
    const text = `${JSON.stringify(content[name], null, 2)}\n`;
    if (text !== current.files[name].text) writes.push({ path: contentPath(name), text });
  }
  for (const upload of uploads) writes.push({ path: upload.path, base64: upload.base64 });
  if (!writes.length) {
    return json(200, { head: current.head, unchanged: true, files: Object.fromEntries(FILES.map((name) => [name, { sha: current.files[name].sha }])) });
  }

  const result = await store.write(writes, { message: 'Update site content from the dashboard' });
  const files = {};
  for (const name of FILES) files[name] = { sha: result.shas[contentPath(name)] ?? current.files[name].sha };
  return json(200, { head: result.head, files });
}

// Returns an Arabic error message, or '' when the upload is acceptable.
function checkUpload(upload) {
  if (!upload || typeof upload.path !== 'string' || typeof upload.base64 !== 'string') return 'بيانات الملف المرفوع غير مكتملة.';
  const match = upload.path.match(UPLOAD_PATH);
  if (!match) return `اسم الملف غير مقبول: ${upload.path}`;
  if (!BASE64.test(upload.base64)) return `محتوى الملف ${upload.path} غير صالح.`;
  const padding = upload.base64.endsWith('==') ? 2 : upload.base64.endsWith('=') ? 1 : 0;
  const size = upload.base64.length / 4 * 3 - padding;
  const ext = match[1];
  if (size > (ext === 'svg' ? MAX_SVG_BYTES : MAX_UPLOAD_BYTES)) return `الملف ${upload.path} أكبر من الحد المسموح (${ext === 'svg' ? '512 كيلوبايت' : '3 ميجابايت'}).`;
  if (ext === 'svg') return checkSvg(upload);
  const head = atob(upload.base64.slice(0, 16));
  const bytes = [...head].map((c) => c.charCodeAt(0));
  const is = (...expected) => expected.every((b, i) => bytes[i] === b);
  const ok = {
    png: () => is(0x89, 0x50, 0x4e, 0x47),
    jpg: () => is(0xff, 0xd8, 0xff),
    jpeg: () => is(0xff, 0xd8, 0xff),
    gif: () => head.startsWith('GIF8'),
    webp: () => head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP',
  }[ext]();
  return ok ? '' : `الملف ${upload.path} ليس صورة ${ext.toUpperCase()} صالحة.`;
}

// SVGs are only used through <img>, which never runs scripts, but a visitor
// could open one directly on the site, so refuse anything scriptable.
function checkSvg(upload) {
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(upload.base64), (c) => c.charCodeAt(0))); }
  catch { return `الملف ${upload.path} ليس نصًا صالحًا.`; }
  if (!/<svg[\s>]/i.test(text)) return `الملف ${upload.path} ليس SVG.`;
  if (/<script|<foreignObject|javascript:|\son[a-z]+\s*=|<!ENTITY|xlink:href\s*=\s*["']?\s*(?!#)|\shref\s*=\s*["']?\s*(?!#)/i.test(text)) {
    return `الملف ${upload.path} يحتوي على أكواد أو روابط غير مسموحة داخل SVG. صدّره من برنامج التصميم بدون سكربتات وروابط.`;
  }
  return '';
}
