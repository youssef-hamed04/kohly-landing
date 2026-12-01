import assert from 'node:assert/strict';
import { mkdtemp, cp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, root } from './build.mjs';
import { safeURL } from './render.mjs';

const temp = await mkdtemp(join(tmpdir(), 'orbita-content-'));
const fixture = join(temp, 'content');
const readJSON = async name => JSON.parse(await readFile(join(fixture, name + '.json'), 'utf8'));
const save = (name, value) => writeFile(join(fixture, name + '.json'), JSON.stringify(value));
const output = name => readFile(join(root, '_site', name), 'utf8');
try {
  await cp(join(root, 'content'), fixture, { recursive: true });
  const settings = await readJSON('settings'), services = await readJSON('services'), projects = await readJSON('projects'), page = await readJSON('page');
  settings.colors.sky = '#123456';
  settings.site_url = 'https://example.org/studio/';
  settings.logo_image = '/assets/img/icon-512.png';
  settings.form_endpoint = 'https://example.org/form';
  const extra = structuredClone(services[0]);
  for (const lang of ['ar', 'en']) {
    extra[lang].id = 'video-motion'; extra[lang].icon = 'video';
    projects[0][lang].image = '/assets/img/og-en.png';
    projects[0][lang].link = 'https://example.org/project?a=1&b=2';
    projects[0][lang].image_alt = 'Image "alt" <safe>';
  }
  services.unshift(extra);
  await save('settings', settings); await save('services', services); await save('projects', projects);
  await build({ contentDir: fixture });
  for (const [lang, file, prefix] of [['ar', 'index.html', ''], ['en', 'en/index.html', '../']]) {
    const html = await output(file);
    assert.ok(html.includes('--sky:#123456;'));
    assert.ok(html.includes('id="video-motion"'));
    assert.ok(html.includes('id="service-6"') && !html.includes('id="service-7"'));
    assert.ok(html.includes(`<img src="${prefix}assets/img/og-en.png" alt="Image &quot;alt&quot; &lt;safe&gt;" width="640" height="480" loading="lazy" decoding="async">`));
    assert.ok(html.includes('<a href="https://example.org/project?a=1&amp;b=2">'));
    // A logo file in the repository carries its real size (icon-512.png is 512 by 512).
    assert.equal((html.match(/<img src="[^"]*" alt="[^"]*" width="512" height="512">/g) || []).length, 2);
    assert.ok(html.includes(`alt="${page[lang].brand_name}" width="512" height="512"`));
    assert.ok(html.includes('data-endpoint="https://example.org/form"'));
    assert.ok(html.includes('https://example.org/studio/assets/img/og-'));
    assert.ok(!html.includes('youssef-hamed04.github.io'));
    assert.deepEqual(JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]).sameAs, settings.social.map(s => s.url));
  }
  assert.ok((await output('404.html')).includes('<img src="https://example.org/studio/assets/img/icon-512.png"'));
  assert.ok((await output('robots.txt')).includes('https://example.org/studio/sitemap.xml'));
  console.log('PASS variants: project image/link, added/reordered video service, color, logo and its size, domain, endpoint, social JSON-LD.');

  await save('projects', []);
  await build({ contentDir: fixture });
  for (const file of ['index.html', 'en/index.html']) {
    const html = await output(file);
    assert.ok(!html.includes('id="work"') && !html.includes('href="#work"'));
  }
  console.log('PASS zero projects: work section and both navigation links omitted in both locales.');

  for (const url of ['javascript:alert(1)', 'data:text/html,test', 'vbscript:test', '//evil.example', '/\\evil.example', '\njavascript:test', '%6aavascript:test', '/%2fexample.com']) assert.equal(safeURL(url), '');
  for (const url of ['https://example.com', 'http://example.com', 'mailto:a@example.com', 'tel:+201000000000', '/assets/uploads/a.webp', '#contact']) assert.equal(safeURL(url), url);
  page.ar.hero.lead = '<img src=x onerror="alert(1)">&';
  page.en.seo.organization_description = '</script><script>alert(1)</script>';
  settings.form_endpoint = 'javascript:alert(1)';
  settings.social[0].url = 'data:text/html,test';
  await save('page', page); await save('settings', settings);
  await build({ contentDir: fixture });
  assert.ok((await output('index.html')).includes('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&amp;'));
  assert.ok(!(await output('index.html')).includes('javascript:'));
  assert.ok((await output('en/index.html')).includes('\\u003c/script>'));
  console.log('PASS security: escaped HTML and JSON-LD; unsafe URL schemes dropped.');

  settings.colors.sky = 'red'; await save('settings', settings);
  await assert.rejects(build({ contentDir: fixture }), /settings.colors.sky: expected #RRGGBB/);
  settings.colors.sky = '#123456'; await save('settings', settings);
  services.push(structuredClone(services[0])); await save('services', services);
  await assert.rejects(build({ contentDir: fixture }), /duplicate service anchor/);
  services.pop(); await save('services', services);
  delete page.ar.hero.lead; await save('page', page);
  await assert.rejects(build({ contentDir: fixture }), /page.ar.hero.lead: required non-empty string/);
  console.log('PASS validation: bad color, duplicate anchor and missing required text rejected.');
} finally {
  await rm(temp, { recursive: true, force: true });
  await build();
  console.log('Seed content unchanged; seed output restored.');
}
