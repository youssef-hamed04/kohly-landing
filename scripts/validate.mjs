const pageStrings = {
  seo: 'title description share_alt share_image organization_description',
  navigation: 'skip label menu services process work language cta',
  hero: 'lead primary secondary visual_label layer_0 layer_1 layer_2 moons_label pause play',
  services: 'title intro', process: 'title intro', work: 'title intro placeholder',
  contact: 'title intro email_label whatsapp_label location_label location',
  form: 'name_label email_label phone_label message_label name_error email_error message_error email_hint message_hint legend not_sure honeypot submit',
  footer: 'tagline copyright', messages: 'success failure mail subject', not_found: 'title heading text home',
};
const colors = ['ink', 'navy_900', 'navy_800', 'navy_600', 'line_strong', 'cobalt', 'sky', 'paper'];
function fail(path, message) { throw new Error(`${path}: ${message}`); }
function object(value, path) { if (!value || typeof value !== 'object' || Array.isArray(value)) fail(path, 'expected an object'); }
function string(value, path, optional = false) {
  if (optional && (value === undefined || value === '')) return;
  if (typeof value !== 'string' || !value.trim()) fail(path, 'required non-empty string');
}
function array(value, path, min = 0) { if (!Array.isArray(value) || value.length < min) fail(path, `expected an array with at least ${min} items`); }
function strings(value, path, min = 0) { array(value, path, min); value.forEach((v, i) => string(v, `${path}[${i}]`)); }
function keys(value, names, path) { object(value, path); for (const key of names.split(' ')) string(value[key], `${path}.${key}`); }

export function validateContent({ settings: s, page, services, projects }, icons) {
  keys(s, 'site_url', 'settings');
  // Optional: empty means the English company name.
  string(s.wordmark, 'settings.wordmark', true);
  let url;
  try { url = new URL(s.site_url); } catch { fail('settings.site_url', 'expected an absolute http(s) URL'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || !s.site_url.endsWith('/') || /[\s\\]/.test(s.site_url)) fail('settings.site_url', 'use an http(s) base URL ending in /, without credentials, query or fragment');
  for (const key of ['logo_image', 'favicon', 'app_icon', 'organization_icon', 'form_endpoint']) string(s[key], `settings.${key}`, true);
  object(s.colors, 'settings.colors');
  for (const key of colors) if (typeof s.colors[key] !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(s.colors[key])) fail(`settings.colors.${key}`, 'expected #RRGGBB');
  for (const key of Object.keys(s.colors)) if (!colors.includes(key)) fail(`settings.colors.${key}`, 'unknown color');
  keys(s.contact, 'email whatsapp_number whatsapp_display', 'settings.contact');
  if (!/^[^\s@?&#<>]+@[^\s@?&#<>]+\.[^\s@?&#<>]+$/.test(s.contact.email)) fail('settings.contact.email', 'invalid email address');
  if (!/^\d+$/.test(s.contact.whatsapp_number)) fail('settings.contact.whatsapp_number', 'international digits only');
  array(s.social, 'settings.social'); s.social.forEach((v, i) => keys(v, 'label url', `settings.social[${i}]`));
  object(page, 'page');
  for (const lang of ['ar', 'en']) {
    const p = page[lang], path = `page.${lang}`;
    keys(p, 'brand_name', path);
    for (const [key, names] of Object.entries(pageStrings)) keys(p[key], names, `${path}.${key}`);
    strings(p.hero.lines, `${path}.hero.lines`, 1);
    strings(p.messages.fields, `${path}.messages.fields`, 5);
    if (p.messages.fields.length !== 5) fail(`${path}.messages.fields`, 'exactly five mail field names required');
    array(p.process.steps, `${path}.process.steps`, 1);
    p.process.steps.forEach((v, i) => keys(v, 'title text', `${path}.process.steps[${i}]`));
  }
  array(services, 'services');
  const ids = new Set();
  // IDs must also avoid fixed page IDs, otherwise moon links and form labels break.
  const reserved = new Set(['main','site-menu','hero-title','services','services-title','process','process-title','work','work-title','contact','contact-title','name','email','phone','message','company-website','name-error','email-error','message-error','email-hint','message-hint']);
  services.forEach((item, i) => {
    const path = `services[${i}]`; object(item, path);
    for (const lang of ['ar', 'en']) {
      keys(item[lang], 'id icon title description', `${path}.${lang}`);
      // Optional: a service without a form label gets no checkbox in the contact form.
      string(item[lang].form_label, `${path}.${lang}.form_label`, true);
      strings(item[lang].tags, `${path}.${lang}.tags`, 1);
    }
    const { id, icon } = item.ar;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) fail(`${path}.ar.id`, 'use lowercase letters, digits and separating hyphens');
    if (ids.has(id)) fail(`${path}.ar.id`, `duplicate service anchor: ${id}`);
    if (reserved.has(id) || /^service-\d+$/.test(id)) fail(`${path}.ar.id`, 'anchor conflicts with a page element');
    ids.add(id);
    if (!Object.hasOwn(icons, icon)) fail(`${path}.ar.icon`, `unknown icon: ${icon}`);
    if (item.en.id !== id || item.en.icon !== icon) fail(path, 'shared id and icon must match in both locales');
  });
  array(projects, 'projects');
  projects.forEach((item, i) => {
    const path = `projects[${i}]`; object(item, path);
    for (const lang of ['ar', 'en']) {
      keys(item[lang], 'title category', `${path}.${lang}`);
      for (const key of ['image', 'link', 'image_alt']) string(item[lang][key], `${path}.${lang}.${key}`, true);
      if (item.ar.image) string(item[lang].image_alt, `${path}.${lang}.image_alt`);
    }
    for (const key of ['image', 'link']) if ((item.ar[key] || '') !== (item.en[key] || '')) fail(path, `shared ${key} must match in both locales`);
  });
}
