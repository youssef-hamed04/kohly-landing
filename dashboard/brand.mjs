// "brand:logo.webp" in a dashboard page file becomes that image from the site's
// assets/brand folder, embedded as a data URI, so the dashboard always shows the
// site's own logo without serving image files of its own.
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const folder = resolve(dirname(fileURLToPath(import.meta.url)), '../assets/brand');
const types = { png: 'image/png', webp: 'image/webp' };

export async function embedBrand(text) {
  const names = [...new Set([...text.matchAll(/(["'])brand:([\w-]+\.(?:png|webp))\1/g)].map((m) => m[2]))];
  for (const name of names) {
    const uri = `data:${types[name.split('.').pop()]};base64,${(await readFile(resolve(folder, name))).toString('base64')}`;
    text = text.replace(new RegExp(`(["'])brand:${name.replace('.', '\\.')}\\1`, 'g'), `$1${uri}$1`);
  }
  return text;
}
