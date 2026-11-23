import { sections, icons } from '/schema.js';

const $ = id => document.getElementById(id);
const clone = value => structuredClone(value);
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const at = (value, path = []) => path.reduce((v, key) => v[key], value);
const reserved = new Set('main site-menu hero-title services services-title process process-title work work-title contact contact-title name email phone message company-website name-error email-error message-error email-hint message-hint'.split(' '));
let data, baseline, metadata, records = [], nav = new Map(), pending = new Map(), previews = new Map();
let serial = 0, failed = false, saving = false, processing = 0, pollToken = 0;
const uid = () => `field-${++serial}`;
function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(text, action, cls = '') {
  const node = el('button', { type: 'button', class: cls }, text);
  node.addEventListener('click', action);
  return node;
}
function svg(key) {
  const source = metadata.icons[key];
  if (!source) return document.createTextNode('');
  // Parse as HTML: the icon markup has no xmlns, and only the HTML parser puts
  // <svg> in the SVG namespace so it renders. The markup comes from the project.
  const parsed = new DOMParser().parseFromString(source, 'text/html').body.firstElementChild;
  const node = document.importNode(parsed, true);
  node.setAttribute('aria-hidden', 'true');
  return node;
}
function status(message, link, label) {
  $('status').replaceChildren(document.createTextNode(message));
  if (link && /^https?:\/\//.test(link)) $('status').append(' ', el('a', { href: link, target: '_blank', rel: 'noopener' }, label));
}
function sectionValues(section, source) {
  if (section.collection) return source[section.collection];
  return section.groups.map(group => group.fields.map(field => group.file === 'page'
    ? ['ar', 'en'].map(lang => at(source.page[lang], group.path)[field.key])
    : at(source.settings, group.path)[field.key]));
}
function dirtyFiles() { return Object.keys(data || {}).filter(name => !equal(data[name], baseline[name])); }
function activeRecords() { return records.filter(r => r.root.isConnected); }
function changed() {
  $('dirty').textContent = dirtyFiles().length ? 'عندك تعديلات لم تُحفظ' : 'كل التعديلات محفوظة';
  for (const section of sections) {
    const entry = nav.get(section.id);
    entry.dot.hidden = equal(sectionValues(section, data), sectionValues(section, baseline));
    const count = activeRecords().filter(r => r.section === section.id && r.error.textContent).length;
    entry.count.hidden = !failed || !count;
    entry.count.textContent = `أخطاء: ${count}`;
  }
  // Unreferenced upload payloads and object URLs are no longer needed.
  const used = imagePaths(data);
  for (const [path, url] of previews) if (!used.has('/' + path)) {
    URL.revokeObjectURL(url); previews.delete(path); pending.delete(path);
  }
}
function imagePaths(value, result = new Set()) {
  if (typeof value === 'string' && value.startsWith('/assets/')) result.add(value);
  else if (value && typeof value === 'object') Object.values(value).forEach(v => imagePaths(v, result));
  return result;
}
function navigate(focus = false) {
  let id = location.hash.slice(1);
  if (!sections.some(s => s.id === id)) { id = sections[0].id; history.replaceState(null, '', `#${id}`); }
  for (const [key, entry] of nav) {
    entry.panel.hidden = key !== id;
    if (key === id) entry.link.setAttribute('aria-current', 'page'); else entry.link.removeAttribute('aria-current');
  }
  if (focus) nav.get(id).panel.querySelector('h1').focus();
}
function ask(title, text, action = 'حذف') {
  return new Promise(resolve => {
    const dialog = $('dialog'), previous = document.activeElement;
    $('dialog-title').textContent = title; $('dialog-text').textContent = text; $('confirm').textContent = action;
    let result = false;
    const yes = () => { result = true; dialog.close(); };
    const no = () => dialog.close();
    $('confirm').addEventListener('click', yes); $('cancel').addEventListener('click', no);
    dialog.addEventListener('close', () => {
      $('confirm').removeEventListener('click', yes); $('cancel').removeEventListener('click', no);
      previous?.focus(); resolve(result);
    }, { once: true });
    dialog.showModal(); $('cancel').focus();
  });
}
function errorMessage(r) {
  const { field: f, get, context } = r, value = get();
  if (r.uploadError) return r.uploadError;
  if (f.type === 'strings' || f.type === 'list') {
    if (value.length < (f.min || 0)) return `أضف ${f.min} عناصر على الأقل.`;
    if (f.max !== undefined && value.length > f.max) return `الحد الأقصى ${f.max} عناصر.`;
    return '';
  }
  const required = !f.optional || (f.key === 'image_alt' && context.item?.ar.image);
  r.controls.forEach(c => { if ('required' in c && c.type !== 'file') c.required = Boolean(required); });
  if (required && !String(value || '').trim()) return 'هذا الحقل مطلوب.';
  if (!value) return '';
  if (f.pattern && !new RegExp(f.pattern).test(value)) return f.patternMessage || 'راجع صيغة هذا الحقل.';
  if (f.type === 'color' && !/^#[0-9a-fA-F]{6}$/.test(value)) return 'اكتب اللون بصيغة #RRGGBB.';
  if (f.type === 'email' && !/^[^\s@?&#<>]+@[^\s@?&#<>]+\.[^\s@?&#<>]+$/.test(value)) return 'اكتب بريدًا إلكترونيًا صحيحًا.';
  if (f.type === 'url') {
    let url;
    try { url = new URL(value); } catch { return 'اكتب رابطًا كاملًا يبدأ بـ https:// أو http://.'; }
    if (!['http:', 'https:'].includes(url.protocol) || /[\s\\]/.test(value)) return 'اكتب رابطًا صحيحًا يبدأ بـ https:// أو http://.';
    if (f.key === 'site_url' && (!value.endsWith('/') || url.username || url.password || url.search || url.hash)) return 'اكتب رابط الموقع منتهيًا بـ /، بدون بيانات دخول أو بحث أو جزء إضافي.';
  }
  if (f.type === 'icon' && !icons.some(i => i.key === value)) return 'اختر أيقونة من القائمة.';
  if (f.key === 'id' && context.collection === 'services') {
    if (reserved.has(value) || /^service-\d+$/.test(value)) return 'هذا الرابط محجوز. اختر اسمًا آخر.';
    if (data.services.filter(item => item.ar.id === value).length > 1) return 'رابط الخدمة مكرر. اختر اسمًا مختلفًا.';
  }
  return '';
}
function validate(r) {
  const message = errorMessage(r);
  r.error.textContent = message; r.error.hidden = !message;
  r.controls.forEach(control => {
    if (message) control.setAttribute('aria-invalid', 'true'); else control.removeAttribute('aria-invalid');
  });
  return !message;
}
function validateRelated() {
  activeRecords().forEach(r => { if (r.error.textContent || (r.field.key === 'image_alt')) validate(r); });
}

// Bindings close over objects, not collection indices: edits remain correct after moves.
function field(parent, f, bindings, context) {
  const root = el('div', { class: 'field' }), labelId = uid();
  const label = el('label', { class: f.compact ? 'field-label sr-only' : 'field-label', id: labelId }, f.label);
  if (!f.compact) label.append(el('span', { class: f.optional ? 'optional' : 'required' }, f.optional ? ' (اختياري)' : ' *'));
  root.append(label);
  const hint = el('p', { class: 'hint', id: uid() }, f.hint || ''); hint.hidden = !f.hint; root.append(hint);
  const pair = el('div', { class: bindings.length === 2 ? 'bilingual' : 'single' }); root.append(pair); parent.append(root);
  bindings.forEach((binding, index) => {
    const box = el('div', { class: 'control' }), id = uid(), tagId = uid(); pair.append(box);
    const language = binding.lang;
    if (language) box.append(el('span', { class: f.compact ? 'language sr-only' : 'language', id: tagId }, language === 'ar' ? 'العربية' : 'الإنجليزية'));
    const error = el('p', { class: 'error', id: uid(), hidden: '' });
    const r = { root: box, field: f, ...binding, context, section: context.section, error, controls: [], edited: false };
    records.push(r);
    const attrs = { id, 'aria-labelledby': `${labelId}${language ? ' ' + tagId : ''}`, 'aria-describedby': `${hint.id} ${error.id}` };
    if (index === 0) label.htmlFor = id;
    const set = value => {
      r.edited = true; r.uploadError = ''; binding.set(value);
      context.refresh?.(); validateRelated(); changed();
    };
    const wire = control => {
      r.controls.push(control);
      control.addEventListener('blur', () => { if (r.edited) { validate(r); changed(); } });
    };
    if (f.type === 'strings' || f.type === 'list') {
      const list = el('div', { 'aria-labelledby': attrs['aria-labelledby'], 'aria-describedby': attrs['aria-describedby'] }); list.tabIndex = -1; box.append(list);
      const add = renderList(list, f, binding.get(), { ...context, lang: language }, () => { r.edited = true; set(binding.get()); validate(r); changed(); });
      add.id = id; add.setAttribute('aria-describedby', attrs['aria-describedby']);
      r.controls.push(add);
    } else if (f.type === 'icon') {
      const grid = el('fieldset', { class: 'icon-grid', 'aria-describedby': attrs['aria-describedby'] });
      grid.append(el('legend', { class: 'sr-only' }, f.label)); box.append(grid);
      icons.forEach((icon, i) => {
        const radio = el('input', { ...attrs, id: i ? uid() : id, type: 'radio', name: id, value: icon.key });
        radio.checked = binding.get() === icon.key; radio.required = !f.optional;
        radio.setAttribute('aria-label', `${f.label}: ${icon.label}`); radio.removeAttribute('aria-labelledby');
        const option = el('label', { class: 'icon-option', for: radio.id }); option.append(radio, svg(icon.key), el('span', {}, icon.label)); grid.append(option);
        radio.addEventListener('change', () => set(icon.key)); wire(radio);
      });
    } else if (f.type === 'image') {
      renderImage(box, r, attrs, set); wire(r.controls.pop());
    } else {
      const control = el(f.type === 'textarea' ? 'textarea' : 'input', attrs);
      if (f.type === 'textarea') control.rows = 3; else control.type = ['email', 'url'].includes(f.type) ? f.type : 'text';
      control.value = binding.get() || ''; control.required = Boolean(!f.optional || (f.key === 'image_alt' && context.item?.ar.image));
      if (f.pattern) control.pattern = f.pattern;
      if (language) { control.lang = language; control.dir = language === 'en' ? 'ltr' : 'rtl'; }
      if (['url', 'email', 'color'].includes(f.type) || ['id', 'whatsapp_number', 'whatsapp_display'].includes(f.key)) {
        control.dir = 'ltr'; control.setAttribute('autocorrect', 'off'); control.setAttribute('autocapitalize', 'none'); control.spellcheck = false;
      }
      if (f.key === 'whatsapp_number') control.inputMode = 'numeric';
      if (f.type === 'color') {
        const row = el('div', { class: 'color-row' }), picker = el('input', { type: 'color', 'aria-label': `${f.label}: اختيار اللون` }), swatch = el('span', { class: 'swatch', 'aria-hidden': 'true' });
        const sync = () => { if (/^#[\da-f]{6}$/i.test(control.value)) { picker.value = control.value; swatch.style.backgroundColor = control.value; } };
        sync(); picker.addEventListener('input', () => { control.value = picker.value; sync(); set(control.value); });
        control.addEventListener('input', sync); row.append(picker, control, swatch); box.append(row);
      } else box.append(control);
      control.addEventListener('input', () => set(control.value)); wire(control);
    }
    box.append(error);
  });
}
function defaults(fields) { return Object.fromEntries(fields.map(f => [f.key, ['strings', 'list'].includes(f.type) ? [] : f.type === 'icon' ? icons[0].key : ''])); }
function renderList(container, spec, array, context, onChange, collection = false) {
  const rows = [], items = el('div'); container.append(items);
  const title = row => (collection ? row.value.ar[spec.itemLabel] : spec.type === 'strings' ? row.value : row.value[spec.itemLabel]) || `عنصر ${rows.indexOf(row) + 1}`;
  function refresh() {
    rows.forEach((row, i) => {
      row.heading.textContent = title(row);
      if (row.icon) row.icon.replaceChildren(svg(row.value.ar.icon));
      row.up.disabled = i === 0; row.down.disabled = i === rows.length - 1;
      row.up.setAttribute('aria-label', `نقل «${title(row)}» لأعلى`); row.down.setAttribute('aria-label', `نقل «${title(row)}» لأسفل`);
      row.remove.setAttribute('aria-label', `حذف «${title(row)}»`);
    });
    add.disabled = spec.max !== undefined && rows.length >= spec.max;
  }
  function move(row, delta, activated) {
    const from = rows.indexOf(row), to = from + delta;
    if (to < 0 || to >= rows.length) return;
    const reference = delta < 0 ? rows[to].node : rows[to].node.nextSibling;
    if (items.moveBefore) items.moveBefore(row.node, reference); else if (reference) reference.before(row.node); else items.append(row.node);
    rows.splice(from, 1); rows.splice(to, 0, row); array.splice(from, 1); array.splice(to, 0, row.value);
    refresh(); onChange();
    (activated.disabled ? (delta < 0 ? row.down : row.up) : activated).focus();
    $('announcement').textContent = `«${title(row)}» الآن في المركز ${to + 1} من ${rows.length}`;
  }
  // A list of plain texts (tags, headline lines) shows each entry as one compact
  // row: the input, then small move and delete buttons with full accessible names.
  const compact = spec.type === 'strings' && !collection;
  function append(value, open = false) {
    const node = el(collection ? 'details' : compact ? 'div' : 'fieldset', { class: collection ? 'collection-item' : compact ? 'list-entry string-entry' : 'list-entry' });
    const row = { node, value }; rows.push(row); items.append(node);
    if (collection) {
      node.open = open;
      const summary = el('summary'), content = el('span', { class: 'summary-content' });
      if (context.collection === 'services') { row.icon = el('span'); content.append(row.icon); }
      row.heading = el('span'); content.append(row.heading); summary.append(content); node.append(summary);
    } else if (compact) { row.heading = el('span', { class: 'sr-only' }); node.append(row.heading); }
    else { row.heading = el('legend'); node.append(row.heading); }
    const actions = el('div', { class: 'actions entry-actions' });
    row.up = button(compact ? '↑' : 'نقل لأعلى', () => move(row, -1, row.up)); row.down = button(compact ? '↓' : 'نقل لأسفل', () => move(row, 1, row.down));
    row.remove = button('حذف', async () => {
      if (array.length <= (spec.min || 0)) { $('announcement').textContent = `لا يمكن الحذف. يلزم ${spec.min} عناصر على الأقل.`; status(`لا يمكن الحذف. يلزم ${spec.min} عناصر على الأقل.`); return; }
      if (collection && !await ask(`حذف «${title(row)}»؟`, 'سيُحذف من الموقع بعد الحفظ والنشر.')) return;
      const i = rows.indexOf(row); rows.splice(i, 1); array.splice(i, 1); node.remove();
      records = activeRecords(); refresh(); onChange();
      const next = rows[i] || rows[i - 1];
      (next?.node.querySelector('summary,input,textarea') || add).focus();
    }, 'danger');
    if (compact) row.remove.textContent = '✕';
    actions.append(row.up, row.down, row.remove);
    const body = el('div', { class: 'collection-body' });
    // Compact rows put the input first so it comes before its buttons in tab order.
    if (compact) node.append(body, actions); else node.append(actions, body);
    const childContext = { ...context, item: collection ? value : context.item, refresh: () => { refresh(); context.refresh?.(); } };
    if (compact) {
      field(body, { key: 'entry', label: spec.label, type: 'text', compact: true }, [{ lang: context.lang, get: () => row.value, set: v => { row.value = v; array[rows.indexOf(row)] = v; } }], childContext);
    } else spec.fields.forEach(f => {
      const bindings = collection
        ? (f.shared ? [{ get: () => value.ar[f.key], set: v => { value.ar[f.key] = v; value.en[f.key] = clone(v); } }]
          : ['ar', 'en'].map(lang => ({ lang, get: () => value[lang][f.key], set: v => { value[lang][f.key] = v; } })))
        : [{ lang: context.lang, get: () => value[f.key], set: v => { value[f.key] = v; } }];
      field(body, f, bindings, childContext);
    });
    return row;
  }
  const add = button(spec.addLabel || 'إضافة عنصر', () => {
    if (spec.max !== undefined && array.length >= spec.max) return;
    const value = collection ? { ar: defaults(spec.fields), en: defaults(spec.fields) } : spec.type === 'strings' ? '' : defaults(spec.fields);
    array.push(value); const row = append(value, true); refresh(); onChange(); row.node.querySelector('input,textarea')?.focus();
  });
  array.forEach((value, i) => append(value, i === 0)); container.append(add); refresh(); return add;
}

async function prepareImage(file, project) {
  const types = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' };
  if (!types[file.type]) throw new Error('اختر صورة PNG أو JPEG أو WebP أو GIF أو SVG.');
  if (file.size > 8 * 1024 * 1024) throw new Error('الصورة أكبر من 8 ميجابايت. اختر صورة أصغر.');
  let blob = file;
  if (project && ['image/png', 'image/jpeg', 'image/webp'].includes(file.type) && globalThis.createImageBitmap) {
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const converted = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .85));
      if (converted?.type === 'image/webp') blob = converted;
    } catch { /* Preserve the source if this browser cannot decode or encode it. */ }
    finally { bitmap?.close(); }
  }
  if (blob.size > (blob.type === 'image/svg+xml' ? 512 * 1024 : 3 * 1024 * 1024)) throw new Error(blob.type === 'image/svg+xml' ? 'ملف SVG أكبر من 512 كيلوبايت.' : 'الصورة بعد المعالجة أكبر من 3 ميجابايت. اختر صورة أصغر.');
  const slug = file.name.replace(/\.[^.]+$/, '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '') || 'image';
  const random = Array.from(crypto.getRandomValues(new Uint8Array(6)), n => 'abcdefghijklmnopqrstuvwxyz0123456789'[n % 36]).join('');
  const path = `assets/uploads/${new Date().toISOString().slice(0, 10)}-${random}-${slug}.${types[blob.type]}`;
  const base64 = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result.split(',')[1]); reader.onerror = () => reject(new Error('تعذّرت قراءة الصورة. حاول مرة أخرى.')); reader.readAsDataURL(blob); });
  return { path, base64, blob };
}
function renderImage(box, record, attrs, set) {
  const preview = el('img', { class: 'image-preview', alt: '' }), filename = el('p', { class: 'filename', dir: 'ltr' });
  const input = el('input', { ...attrs, type: 'file', class: 'sr-only file-input', 'aria-required': String(!record.field.optional), accept: 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml' });
  const label = el('label', { class: 'file-label', for: input.id }, 'اختيار صورة');
  const progress = el('progress', { 'aria-label': 'جارٍ تجهيز الصورة', hidden: '' });
  const actions = el('div', { class: 'actions' }); actions.append(input, label);
  const update = () => {
    const value = record.get(); preview.hidden = !value; filename.textContent = value ? value.split('/').pop() : 'لم تُختر صورة';
    input.required = !record.field.optional && !value;
    if (value) preview.src = previews.get(value.slice(1)) || metadata.assetBase + value.replace(/^\//, ''); else preview.removeAttribute('src');
  };
  if (record.field.optional) actions.append(button('إزالة الصورة', () => { set(''); update(); validate(record); }, 'danger'));
  input.addEventListener('change', async () => {
    const file = input.files[0]; if (!file) return;
    processing++; input.disabled = true; progress.hidden = file.size < 512 * 1024;
    try {
      const result = await prepareImage(file, record.context.collection === 'projects' && record.field.key === 'image');
      if (!box.isConnected) return;
      pending.set(result.path, result.base64); previews.set(result.path, URL.createObjectURL(result.blob)); set('/' + result.path); update(); validate(record);
    } catch (error) { record.uploadError = error.message; validate(record); changed(); }
    finally { processing--; input.disabled = false; input.value = ''; progress.hidden = true; }
  });
  box.append(preview, filename, actions, progress); record.controls.push(input); update();
}

function render() {
  records = []; nav.clear(); $('navigation').replaceChildren(); $('editor').replaceChildren();
  for (const section of sections) {
    const link = el('a', { href: `#${section.id}` }, section.title), dot = el('span', { class: 'dirty-dot', role: 'img', 'aria-label': 'تعديلات لم تُحفظ', hidden: '' }), count = el('span', { class: 'error-count', hidden: '' });
    link.append(dot, count); $('navigation').append(link);
    const panel = el('section', { 'aria-labelledby': `title-${section.id}` });
    panel.append(el('h1', { id: `title-${section.id}`, tabindex: '-1' }, section.title), el('p', { class: 'section-intro' }, section.hint || 'عدّل المحتوى، ثم احفظ لنشره على الموقع.'));
    $('editor').append(panel); nav.set(section.id, { link, dot, count, panel });
    const context = { section: section.id, collection: section.collection };
    if (section.collection) renderList(panel, section, data[section.collection], context, () => { validateRelated(); changed(); }, true);
    else for (const group of section.groups) {
      const groupNode = el('fieldset', { class: 'group' }); groupNode.append(el('legend', {}, group.title));
      if (group.hint) groupNode.append(el('p', { class: 'hint' }, group.hint)); panel.append(groupNode);
      group.fields.forEach(f => {
        const bindings = (group.file === 'page' ? ['ar', 'en'] : [null]).map(lang => {
          const object = at(lang ? data.page[lang] : data.settings, group.path);
          return { lang, get: () => object[f.key], set: v => { object[f.key] = v; } };
        });
        field(groupNode, f, bindings, context);
      });
    }
  }
  $('user').textContent = metadata.user === 'local' ? 'على هذا الجهاز' : metadata.user;
  $('logout').hidden = metadata.user === 'local'; $('site').href = metadata.siteUrl; $('site').hidden = false;
  $('form').hidden = false; $('loading').hidden = true; navigate(); changed();
}
async function load() {
  $('loading').hidden = false; $('loading').textContent = 'جارٍ تحميل المحتوى…'; $('form').hidden = true;
  try {
    const response = await fetch('/api/content', { cache: 'no-store' });
    if (response.status === 401) { location.assign('/login'); return; }
    if (!response.ok) throw new Error('تعذّر تحميل المحتوى. تحقق من الاتصال وحاول مرة أخرى.');
    const result = await response.json();
    pollToken++; previews.forEach(url => URL.revokeObjectURL(url)); previews.clear(); pending.clear();
    metadata = result; baseline = Object.fromEntries(Object.entries(result.files).map(([name, file]) => [name, clone(file.data)])); data = clone(baseline); failed = false;
    status(''); render();
  } catch { $('loading').replaceChildren(el('p', {}, 'تعذّر تحميل المحتوى. تحقق من الاتصال وحاول مرة أخرى.'), button('إعادة المحاولة', load)); }
}
async function pollDeploy(head) {
  const token = ++pollToken, deadline = Date.now() + 360000;
  async function poll() {
    if (token !== pollToken) return;
    try {
      const response = await fetch('/api/deploy', { cache: 'no-store' });
      if (!response.ok) throw new Error();
      const result = await response.json(); if (token !== pollToken) return;
      if (result.status === 'local') { status('تم الحفظ في ملفات المشروع على هذا الجهاز. للنشر: اعمل commit و push.'); return; }
      if (result.sha === head && result.status === 'completed') {
        if (result.conclusion === 'success') status('تم النشر. التعديلات ظاهرة على الموقع الآن.', metadata.siteUrl, 'عرض الموقع');
        else status('تعذّر النشر.', result.url, 'عرض تفاصيل النشر');
        return;
      }
    } catch { /* Retry deployment reads until the deadline, preserving the saved baseline. */ }
    if (Date.now() >= deadline) { status('تم الحفظ. قد يستمر النشر قليلًا. راجع الموقع بعد دقائق.', metadata.siteUrl, 'عرض الموقع'); return; }
    setTimeout(poll, 10000);
  }
  await poll();
}
async function save(event) {
  event.preventDefault(); if (saving) return;
  if (processing) { status('انتظر حتى تنتهي معالجة الصور، ثم احفظ.'); return; }
  const all = activeRecords(); all.forEach(validate); failed = true; changed();
  const first = sections.flatMap(s => all.filter(r => r.section === s.id && r.error.textContent))[0];
  if (first) {
    location.hash = first.section; navigate();
    let ancestor = first.root.parentElement; while (ancestor) { if (ancestor.tagName === 'DETAILS') ancestor.open = true; ancestor = ancestor.parentElement; }
    first.controls[0]?.focus(); status('راجع الحقول الموضّحة قبل الحفظ.'); return;
  }
  const names = dirtyFiles(); if (!names.length) { status('لا توجد تعديلات للحفظ.'); return; }
  saving = true; pollToken++; $('save').disabled = true; $('save').textContent = 'جارٍ الحفظ…'; $('editor').inert = true;
  const snapshot = clone(data), paths = imagePaths(snapshot), uploads = [...pending].filter(([path]) => paths.has('/' + path)).map(([path, base64]) => ({ path, base64 }));
  const files = Object.fromEntries(names.map(name => [name, { sha: metadata.files[name].sha, data: snapshot[name] }]));
  status('جارٍ حفظ التعديلات…');
  try {
    const response = await fetch('/api/content', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-orbita-dashboard': '1' }, body: JSON.stringify({ files, uploads }) });
    let result; try { result = await response.json(); } catch { throw new Error('تعذّر الحفظ. تحقق من الاتصال واضغط حفظ ونشر للمحاولة مرة أخرى.'); }
    if (response.status === 401) {
      // Keep the edits on screen: sign in from a new tab, then save again here.
      status('انتهت الجلسة، ولم يتم الحفظ. سجّل الدخول في تبويب جديد ثم اضغط حفظ ونشر هنا مرة أخرى.', `${location.origin}/login`, 'فتح صفحة الدخول');
      return;
    }
    if (response.status === 409) {
      status(result.message || 'حفظ شخص آخر تعديلات جديدة. أعد التحميل قبل المتابعة.');
      $('status').append(button('إعادة تحميل', async () => { if (await ask('إعادة تحميل المحتوى؟', 'ستفقد كل التعديلات التي لم تُحفظ.', 'إعادة تحميل')) await load(); })); return;
    }
    if (!response.ok) throw new Error(response.status === 400 || response.status === 422 ? result.message || 'راجع البيانات وحاول مرة أخرى.' : 'تعذّر الحفظ. اضغط حفظ ونشر للمحاولة مرة أخرى.');
    names.forEach(name => { baseline[name] = snapshot[name]; metadata.files[name].sha = result.files?.[name]?.sha || metadata.files[name].sha; });
    metadata.head = result.head; metadata.siteUrl = snapshot.settings.site_url; $('site').href = metadata.siteUrl;
    uploads.forEach(({ path }) => pending.delete(path)); failed = false; changed();
    status('تم الحفظ. جارٍ النشر على الموقع…'); void pollDeploy(result.head);
  } catch (error) { status(error instanceof TypeError ? 'تعذّر الاتصال. اضغط حفظ ونشر للمحاولة مرة أخرى.' : error.message || 'تعذّر الحفظ. حاول مرة أخرى.'); }
  finally { saving = false; $('save').disabled = false; $('save').textContent = 'حفظ ونشر'; $('editor').inert = false; }
}
$('form').addEventListener('submit', save);
window.addEventListener('hashchange', () => { if (data) navigate(); });
window.addEventListener('beforeunload', event => { if (dirtyFiles().length || processing) { event.preventDefault(); event.returnValue = ''; } });
void load();
