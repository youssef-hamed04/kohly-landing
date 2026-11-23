// Manages who can sign in to the online dashboard.
//
//   node users.mjs add <email>      add a user, or change their password
//   node users.mjs remove <email>   remove a user (their sessions end at once)
//   node users.mjs list             show the emails that can sign in
//
// Passwords are typed here and never stored: only PBKDF2 hashes are kept, in
// .users.json next to this file (not committed) and in the worker's USERS
// secret on Cloudflare. The first `add` also creates the SESSION_SECRET secret.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './src/auth.js';

const here = dirname(fileURLToPath(import.meta.url));
const store = resolve(here, '.users.json');
const ITERATIONS = 100000;
const MIN_LENGTH = 12;

const load = () => (existsSync(store) ? JSON.parse(readFileSync(store, 'utf8')) : { users: {}, sessionSecretSet: false });
const save = (state) => writeFileSync(store, `${JSON.stringify(state, null, 2)}\n`);

// Sends a secret to Cloudflare through wrangler's standard input, so it never appears in a command line.
function putSecret(name, value) {
  const result = spawnSync('npx', ['wrangler', 'secret', 'put', name], {
    cwd: here, input: value, stdio: ['pipe', 'inherit', 'inherit'], shell: process.platform === 'win32',
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
  });
  if (result.status !== 0) throw new Error(`Could not save ${name} on Cloudflare. Run \`npx wrangler login\` and try again.`);
}

// Reads a line without echoing it.
function askHidden(prompt) {
  return new Promise((resolvePromise) => {
    process.stdout.write(prompt);
    const stdin = process.stdin;
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (char) => {
      if (char === '\r' || char === '\n') {
        stdin.setRawMode?.(false); stdin.pause(); stdin.off('data', onData);
        process.stdout.write('\n'); resolvePromise(value);
      } else if (char === '\u0003') {
        process.stdout.write('\n'); process.exit(130);
      } else if (char === '\u007f' || char === '\b') {
        value = value.slice(0, -1);
      } else {
        value += char;
      }
    };
    stdin.on('data', onData);
  });
}

const [command, rawEmail] = process.argv.slice(2);
const email = (rawEmail || '').trim().toLowerCase();
const state = load();

if (command === 'list') {
  const emails = Object.keys(state.users);
  console.log(emails.length ? emails.join('\n') : 'No users yet. Add one with: node users.mjs add you@example.com');
} else if (command === 'add' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  const password = await askHidden(`Password for ${email} (at least ${MIN_LENGTH} characters): `);
  if (password.length < MIN_LENGTH) { console.error(`The password must be at least ${MIN_LENGTH} characters.`); process.exit(1); }
  if (await askHidden('Type it again: ') !== password) { console.error('The two passwords do not match.'); process.exit(1); }
  const salt = randomBytes(16);
  const hash = await hashPassword(password, salt, ITERATIONS);
  state.users[email] = { salt: salt.toString('base64'), hash: Buffer.from(hash).toString('base64'), iterations: ITERATIONS };
  if (!state.sessionSecretSet) {
    putSecret('SESSION_SECRET', randomBytes(32).toString('base64'));
    state.sessionSecretSet = true;
  }
  putSecret('USERS', JSON.stringify(state.users));
  save(state);
  console.log(`${email} can now sign in.`);
} else if (command === 'remove' && state.users[email]) {
  delete state.users[email];
  putSecret('USERS', JSON.stringify(state.users));
  save(state);
  console.log(`${email} removed. Their sessions have ended.`);
} else {
  console.log('Usage:\n  node users.mjs add <email>\n  node users.mjs remove <email>\n  node users.mjs list');
  if (command === 'remove') console.error(`No user ${email}.`);
  process.exitCode = command ? 1 : 0;
}
