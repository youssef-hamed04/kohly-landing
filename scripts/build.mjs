import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { icons } from './icons.mjs';
import { imageSize } from './image-size.mjs';
import { renderPage, render404, renderText, resolveNames } from './render.mjs';
import { validateContent } from './validate.mjs';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export async function build({ contentDir = resolve(root, 'content'), outputDir = resolve(root, '_site') } = {}) {
  // Only this known output directory may be recursively removed.
  if (resolve(outputDir) !== resolve(root, '_site')) throw new Error('Output must be the repository _site directory');
  const data = {};
  for (const name of ['settings', 'page', 'services', 'projects']) {
    try { data[name] = JSON.parse(await readFile(resolve(contentDir, `${name}.json`), 'utf8')); }
    catch (error) { throw new Error(`${name}.json: ${error.message}`); }
  }
  validateContent(data, icons);
  const site = resolveNames(data);
  // A logo file in this repository gets its real size, so the header does not shift as it loads.
  // A missing or unreadable file only loses the size; it does not stop the site from publishing.
  const logoPath = site.settings.logo_image.trim();
  if (/^\/?assets\//.test(logoPath) && !logoPath.includes('..')) {
    try { site.settings.logo_size = imageSize(await readFile(resolve(root, logoPath.replace(/^\//, '')))); }
    catch (error) { console.warn(`settings.logo_image: ${error.message}`); }
  }
  const templates = {};
  for (const name of ['page.html', '404.html', 'sitemap.xml', 'robots.txt']) {
    templates[name] = await readFile(resolve(root, 'scripts/templates', name), 'utf8');
  }
  const buildDate = new Date().toISOString().slice(0, 10);
  // Render everything before replacing the previous successful output.
  const files = {
    'index.html': renderPage(templates['page.html'], site, 'ar'),
    'en/index.html': renderPage(templates['page.html'], site, 'en'),
    '404.html': render404(templates['404.html'], site),
    'sitemap.xml': renderText(templates['sitemap.xml'], { site_url: data.settings.site_url, build_date: buildDate }),
    'robots.txt': renderText(templates['robots.txt'], { site_url: data.settings.site_url }, false),
    '.nojekyll': '',
  };
  await rm(outputDir, { recursive: true, force: true });
  await mkdir(resolve(outputDir, 'en'), { recursive: true });
  for (const [name, value] of Object.entries(files)) await writeFile(resolve(outputDir, name), value);
  await cp(resolve(root, 'assets'), resolve(outputDir, 'assets'), { recursive: true });
  console.log(`Built _site/ (ar, en, 404, sitemap, robots, assets; lastmod ${buildDate}).`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build().catch(error => { console.error(`Build failed: ${error.message}`); process.exitCode = 1; });
}
