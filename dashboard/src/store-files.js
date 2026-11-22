// Local store for the dev server (Node only): reads and writes the project files
// directly. File versions use Git's blob hash, the same value GitHub reports.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve, sep } from 'node:path';
import { contentPath } from './api.js';

const blobSha = (buffer) => createHash('sha1').update(`blob ${buffer.length}\0`).update(buffer).digest('hex');

export class FileStore {
  constructor(root) {
    this.root = resolve(root);
  }

  path(relative) {
    const absolute = resolve(this.root, relative);
    if (!absolute.startsWith(this.root + sep)) throw new Error(`Path outside the project: ${relative}`);
    return absolute;
  }

  async read(names) {
    const files = {};
    for (const name of names) {
      const buffer = await readFile(this.path(contentPath(name)));
      files[name] = { sha: blobSha(buffer), text: buffer.toString('utf8') };
    }
    return { head: 'local', assetBase: '/', files };
  }

  async write(writes) {
    const shas = {};
    for (const write of writes) {
      const buffer = write.base64 === undefined ? Buffer.from(write.text, 'utf8') : Buffer.from(write.base64, 'base64');
      const target = this.path(write.path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, buffer);
      shas[write.path] = blobSha(buffer);
    }
    return { head: 'local', shas };
  }

  async deployStatus() {
    return { status: 'local', conclusion: null, url: null, sha: 'local', updated_at: new Date().toISOString() };
  }
}
