// Content store backed by the GitHub repository (used by the Cloudflare worker).
// Every save becomes one commit on the branch, which triggers the site deploy.
import { ConflictError, contentPath } from './api.js';

const API = 'https://api.github.com';

class GitHubError extends Error {
  constructor(status, message) {
    super(`GitHub ${status}: ${message}`);
    this.status = status;
  }
}

export class GitHubStore {
  constructor(env) {
    if (!env.GITHUB_TOKEN) throw new Error('GITHUB_TOKEN secret is not set');
    this.token = env.GITHUB_TOKEN;
    this.repo = env.GITHUB_REPO;
    this.branch = env.GITHUB_BRANCH || 'main';
    this.workflow = env.DEPLOY_WORKFLOW || 'deploy.yml';
    this.author = { name: env.COMMIT_NAME || 'Orbita dashboard', email: env.COMMIT_EMAIL };
  }

  async api(path, { method = 'GET', body } = {}) {
    const response = await fetch(`${API}/repos/${this.repo}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${this.token}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'orbita-dashboard',
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw new GitHubError(response.status, (await response.text()).slice(0, 300));
    return response.json();
  }

  async head() {
    return (await this.api(`/git/ref/heads/${this.branch}`)).object.sha;
  }

  async read(names) {
    const head = await this.head();
    const entries = await Promise.all(names.map(async (name) => {
      const file = await this.api(`/contents/${contentPath(name)}?ref=${head}`);
      const bytes = Uint8Array.from(atob(file.content.replace(/\s/g, '')), (c) => c.charCodeAt(0));
      return [name, { sha: file.sha, text: new TextDecoder().decode(bytes) }];
    }));
    // Pinned to the commit so previews show exactly the saved files.
    return { head, assetBase: `https://raw.githubusercontent.com/${this.repo}/${head}/`, files: Object.fromEntries(entries) };
  }

  async write(writes, { message }) {
    const head = await this.head();
    const { tree } = await this.api(`/git/commits/${head}`);
    const blobs = await Promise.all(writes.map((write) => this.api('/git/blobs', {
      method: 'POST',
      body: write.base64 === undefined ? { content: write.text, encoding: 'utf-8' } : { content: write.base64, encoding: 'base64' },
    })));
    const newTree = await this.api('/git/trees', {
      method: 'POST',
      body: { base_tree: tree.sha, tree: writes.map((write, i) => ({ path: write.path, mode: '100644', type: 'blob', sha: blobs[i].sha })) },
    });
    const date = new Date().toISOString();
    const identity = this.author.email ? { ...this.author, date } : undefined;
    const commit = await this.api('/git/commits', {
      method: 'POST',
      body: { message, tree: newTree.sha, parents: [head], ...(identity ? { author: identity, committer: identity } : {}) },
    });
    try {
      // Not forced: if the branch moved since `head`, GitHub refuses and nothing is lost.
      await this.api(`/git/refs/heads/${this.branch}`, { method: 'PATCH', body: { sha: commit.sha, force: false } });
    } catch (error) {
      if (error instanceof GitHubError && error.status === 422) throw new ConflictError('Branch moved during save');
      throw error;
    }
    return { head: commit.sha, shas: Object.fromEntries(writes.map((write, i) => [write.path, blobs[i].sha])) };
  }

  async deployStatus() {
    const { workflow_runs: runs = [] } = await this.api(`/actions/workflows/${this.workflow}/runs?branch=${this.branch}&per_page=1`);
    const run = runs[0];
    if (!run) return { status: 'unknown', conclusion: null, url: null, sha: null, updated_at: null };
    return { status: run.status, conclusion: run.conclusion, url: run.html_url, sha: run.head_sha, updated_at: run.updated_at };
  }
}
