// Builds one version of the app in a folder of its own, with made-up settings: a commit, or the files as they are now.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = join(import.meta.dirname, '..');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1e9 });
export const DATABASE = { project: 'demo-baby', auth: 'http://127.0.0.1:4360', firestore: 'http://127.0.0.1:4361' }; // the ports are in emulators.json

// version: a commit, a folder that holds a finished build, or nothing for the files as they are now. testDatabase: talk to the emulators instead of Firebase.
// shortcut: an older commit is built with today's packages; install its own in its folder once a package update changes the app.
export function build(version, { testDatabase = false } = {}) {
  if (version && existsSync(join(version, 'index.html'))) return resolve(version);
  const name = version ? git('rev-parse', '--short', `${version}^{commit}`).trim() : 'now', dir = join(root, '.builds', testDatabase ? `${name}-test-database` : name), out = join(dir, 'out');
  if (version && existsSync(join(out, 'sw.js'))) return out; // sw.js is finished last, and a commit never changes
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  if (version) execFileSync('tar', ['-x', '-C', dir], { input: execFileSync('git', ['archive', version], { cwd: root, maxBuffer: 1e9 }) });
  else for (const f of git('ls-files', '-coz', '--exclude-standard').split('\0')) if (f && existsSync(join(root, f))) cpSync(join(root, f), join(dir, f));
  rmSync(join(dir, 'package-lock.json'), { force: true }); // so Next.js finds the project's own packages above this folder
  if (testDatabase) {
    const file = join(dir, 'src/store/log.ts'), code = readFileSync(file, 'utf8');
    const { hostname, port } = new URL(DATABASE.firestore);
    const patched = code.replace(/^ *fb = \{.*\n/m, line => `fs.connectFirestoreEmulator(db, '${hostname}', ${port});\n${line}au.connectAuthEmulator(fb.auth, '${DATABASE.auth}', { disableWarnings: true });\n`);
    if (patched === code) throw Error('src/store/log.ts has changed: the place to connect the test database was not found.');
    writeFileSync(file, patched);
  }
  const settings = ['API_KEY', 'AUTH_DOMAIN', 'STORAGE_BUCKET', 'MESSAGING_SENDER_ID', 'APP_ID', 'VAPID_KEY'].map(k => [`NEXT_PUBLIC_FIREBASE_${k}`, 'x']);
  console.log(`Building ${name}...`);
  execFileSync('npm', ['run', 'build'], { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, ...Object.fromEntries(settings), NEXT_PUBLIC_FIREBASE_PROJECT_ID: DATABASE.project } });
  return out;
}
