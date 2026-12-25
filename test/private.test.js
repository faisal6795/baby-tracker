// Nothing private may reach the public repo, and no name or birth date the published files.
// The values are read from .env and private/words.txt (one name or date per line). Both stay on this computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

const root = join(import.meta.dirname, '..'), read = f => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8') : '');
const isFile = f => statSync(join(root, f), { throwIfNoEntry: false })?.isFile();
const settings = Object.entries(parseEnv(read('.env'))).flatMap(([key, value]) => value.split(',').map(v => [key, v.trim()]));
const words = read('private/words.txt').split('\n').map((w, i) => [`private/words.txt line ${i + 1}`, w.trim()]);

// Names the file and the setting, never the value itself. "1 May 2020" is not found inside "21 May 2020".
function leaks(files, secrets) {
  const known = secrets.filter(([, v]) => v).map(([where, v]) => [where, new RegExp(`(?<!\\d)${RegExp.escape(v)}(?!\\d)`, 'i')]);
  return files.filter(isFile).flatMap(f => {
    const text = `${f}\n${read(f)}`;
    return known.filter(([, x]) => x.test(text)).map(([where]) => `${f} holds ${where}`);
  });
}

test('there are names and birth dates to look for', { skip: !words.some(([, w]) => w) && 'private/words.txt has no words' }, () => {});

test('no private value is in a file that Git would publish', { skip: !read('.env') && 'no .env' }, () => {
  const files = execFileSync('git', ['ls-files', '-coz', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\0');
  assert.deepEqual(leaks(files, [...settings, ...words]), []);
});

test('no name, birth date or user ID is in the published app', { skip: !existsSync(join(root, 'out')) && 'not built yet' }, () => {
  const files = readdirSync(join(root, 'out'), { recursive: true }).map(f => join('out', f));
  assert.deepEqual(leaks(files, [...settings.filter(([key]) => !key.startsWith('NEXT_PUBLIC_')), ...words]), []); // the others have to be in the app
});
