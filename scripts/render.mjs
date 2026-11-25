import { icons } from './icons.mjs';

export const escapeHTML = value => String(value).replace(/[&<>"'’]/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;', '’': '&#8217;',
})[c]);

// Reject scheme-relative URLs, backslashes, control characters and encoded equivalents.
// A colon in a relative path's first segment is interpreted as a scheme by browsers.
export function safeURL(value) {
  if (typeof value !== 'string') return '';
  const url = value.trim();
  let decoded;
  try { decoded = decodeURIComponent(url); } catch { return ''; }
  if (/[\u0000-\u0020\u007f\\]/.test(url) || /[\u0000-\u001f\u007f\\]/.test(decoded) || decoded.startsWith('//')) return '';
  if (/^[a-z][a-z\d+.-]*:/i.test(decoded)) {
    if (!/^(https?:|mailto:|tel:)/i.test(url)) return '';
    try { return ['http:', 'https:', 'mailto:', 'tel:'].includes(new URL(url).protocol) ? url : ''; } catch { return ''; }
  }
  if (decoded.split(/[/?#]/, 1)[0].includes(':')) return '';
  return url;
}

function media(value, settings, lang, absolute = false) {
  const url = safeURL(value);
  if (!url || /^[a-z][a-z\d+.-]*:/i.test(url)) return url;
  const path = url.replace(/^(?:\.\/|\/)/, '');
  if (absolute) return new URL(path, settings.site_url).href;
  return (lang === 'en' ? '../' : '') + path;
}

export function renderText(template, values, escape = true) {
  return template.replace(/{{([\w.]+)}}/g, (_, key) => {
    const value = key.split('.').reduce((o, k) => o?.[k], values);
    if (typeof value !== 'string') throw new Error(`Missing template value: ${key}`);
    return escape ? escapeHTML(value) : value;
  });
}

const logoMark = '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="5.75" stroke="currentColor" stroke-width="2.5"/><path class="orbit" d="M2.48 18.75A12.5 6.5 -25 1 0 20.07 6.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

function logo(settings, page, lang, absolute = false) {
  const src = media(settings.logo_image, settings, lang, absolute);
  if (src) return `<img src="${escapeHTML(src)}" alt="${escapeHTML(page.brand_name)}" height="32">`;
  const mark = absolute ? logoMark.replace(' class="orbit"', '').replace(/stroke="currentColor"(?= stroke-width="2")/, `stroke="${settings.colors.sky}"`) : logoMark;
  return mark + (lang === 'ar' ? `<span lang="en">${escapeHTML(settings.wordmark)}</span>` : escapeHTML(settings.wordmark));
}

const colorStyle = settings => `<style>:root{${Object.entries(settings.colors).map(([key, value]) => `--${key.replaceAll('_', '-')}:${value};`).join('')}}</style>`;
const faviconType = settings => /\.svg(?:[?#]|$)/i.test(safeURL(settings.favicon)) ? ' type="image/svg+xml"' : '';

// The company name is written once (page.<lang>.brand_name). Any text can say
// {الاسم} or {name} to use it, and an empty logo wordmark uses the English name.
const NAME = /\{(?:الاسم|name)\}/g;
function withName(value, name) {
  if (typeof value === 'string') return value.replace(NAME, name);
  if (Array.isArray(value)) return value.map((item) => withName(item, name));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withName(v, name)]));
  return value;
}
export function resolveNames({ settings, page, services, projects }) {
  const name = { ar: page.ar.brand_name, en: page.en.brand_name };
  const localized = (item) => ({ ...item, ar: withName(item.ar, name.ar), en: withName(item.en, name.en) });
  return {
    settings: { ...settings, wordmark: settings.wordmark || name.en },
    page: { ar: withName(page.ar, name.ar), en: withName(page.en, name.en) },
    services: services.map(localized),
    projects: projects.map(localized),
  };
}

// Only these renderer-owned fragments bypass escaping. No content can supply markup.
function interpolate(template, values, fragments) {
  return template.replace(/{{([\w.]+)}}/g, (_, key) => {
    if (Object.hasOwn(fragments, key)) return fragments[key];
    const value = key.split('.').reduce((o, k) => o?.[k], values);
    if (typeof value !== 'string') throw new Error(`Missing template value: ${key}`);
    return escapeHTML(value);
  });
}

export function renderPage(template, data, lang) {
  const { settings: s, page, services, projects } = data;
  const p = page[lang];
  const ar = lang === 'ar';
  const e = escapeHTML;
  const org = {
    '@context': 'https://schema.org', '@type': 'Organization', name: s.wordmark,
    alternateName: page.ar.brand_name, url: s.site_url,
    logo: media(s.organization_icon || s.app_icon, s, lang, true), description: p.seo.organization_description,
    sameAs: s.social.map(link => safeURL(link.url)).filter(Boolean),
  };
  // Match the original JSON whitespace while still serializing every value safely.
  const json = JSON.stringify(org).replace(/("(?:\\.|[^"\\])*"|[:,])/g, token => token === ':' || token === ',' ? token + ' ' : token).replaceAll('<', '\\u003c');
  const fragments = {
    json_ld: json,
    color_style: colorStyle(s), favicon_type: faviconType(s),
    logo: logo(s, p, lang),
    language_dir: ar ? '' : ' dir="rtl"', input_dir: ar ? ' dir="ltr"' : '',
    hero_lines: p.hero.lines.map(line => `<span class="line">${e(line)}</span>`).join(' '),
    work_link: projects.length ? `<li><a href="#work">${e(p.navigation.work)}</a></li>` : '',
    service_rows: services.map(item => {
      const v = item[lang];
      return `<li class="service-row" id="${e(item.ar.id)}">${icons[item.ar.icon]}<h3>${e(v.title)}</h3><div><p>${e(v.description)}</p><ul class="tags">${v.tags.map(tag => `<li>${e(tag)}</li>`).join('')}</ul></div></li>`;
    }).join('\n'),
    steps: p.process.steps.map((step, i) => `<li><span class="step-number" aria-hidden="true">${new Intl.NumberFormat(ar ? 'ar-EG' : 'en', { useGrouping: false }).format(i + 1)}</span><h3>${e(step.title)}</h3><p>${e(step.text)}</p></li>`).join('\n'),
    projects: projects.map(item => {
      const v = item[lang], image = media(item.ar.image, s, lang), link = media(item.ar.link, s, lang);
      const picture = image ? `<img src="${e(image)}" alt="${e(v.image_alt)}" width="640" height="480" loading="lazy" decoding="async">` : e(p.work.placeholder);
      const title = link ? `<a href="${e(link)}">${e(v.title)}</a>` : e(v.title);
      const comment = image ? '' : '<!-- Replace with a real project: <img src="..." width="640" height="480" alt="..." loading="lazy"> -->\n';
      return `${comment}<li><div class="project-media">${picture}</div><h3>${title}</h3><p>${e(v.category)}</p></li>`;
    }).join('\n'),
    service_options: [...services.map(item => item[lang].form_label).filter(Boolean), p.form.not_sure].map((label, i) => `<label for="service-${i}"><input id="service-${i}" type="checkbox" name="services" value="${e(label)}">${e(label)}</label>`).join('\n'),
    form_messages: ['success', 'failure', 'mail', 'subject'].map(key => `data-message-${key}="${e(p.messages[key])}"`).concat(p.messages.fields.map((label, i) => `data-message-field-${i}="${e(label)}"`)).join(' '),
    social_links: s.social.map(link => `<li><a href="${e(safeURL(link.url))}">${e(link.label)}</a></li>`).join(''),
  };
  if (!projects.length) template = template.replace(/<section id="work"[\s\S]*?<\/section>\s*/, '');
  return interpolate(template, {
    ...p, lang, dir: ar ? 'rtl' : 'ltr', locale: ar ? 'ar_EG' : 'en_US', alternate_locale: ar ? 'en_US' : 'ar_EG',
    site_url: s.site_url, page_url: s.site_url + (ar ? '' : 'en/'), wordmark: s.wordmark,
    share_url: media(p.seo.share_image, s, lang, true), ink: s.colors.ink,
    favicon: media(s.favicon, s, lang), app_icon: media(s.app_icon, s, lang),
    asset_prefix: ar ? '' : '../', language_path: ar ? 'en/' : '../', other_lang: ar ? 'en' : 'ar',
    ...s.contact, endpoint: safeURL(s.form_endpoint),
  }, fragments);
}

export function render404(template, { settings: s, page }) {
  // Preserve seed markup but use configured colors in its standalone CSS and SVG.
  const defaults = { ink: '#060D20', navy_800: '#10224A', navy_600: '#1C3F79', line_strong: '#6A8FD0', sky: '#9DBEF3' };
  for (const [key, value] of Object.entries(defaults)) template = template.replaceAll(value, s.colors[key]);
  return interpolate(template, {
    ...page, site_url: s.site_url, ink: s.colors.ink,
    favicon: media(s.favicon, s, 'ar', true), app_icon: media(s.app_icon, s, 'ar', true),
  }, { logo: logo(s, page.ar, 'ar', true), color_style: colorStyle(s), favicon_type: faviconType(s) });
}
