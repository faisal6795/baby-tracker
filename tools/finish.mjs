// After `next build`: tells out/sw.js which files to keep on the phone, and gives the build its own version.
// One wrong name in that list would keep every phone on the old version, so anything odd stops here.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const out = process.argv[2] ?? join(import.meta.dirname, '../out');
// Left out: hidden files (Firebase does not publish them), the "not found" pages, source maps and sw.js itself.
const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => relative(out, join(f.parentPath, f.name)))
  .filter(f => !/(^|\/)\.|^(404|_not-found)[./]|\.map$|^sw\.js$/.test(f)).sort();

const missing = new Set(['index.html', 'index.txt', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png']);
for (const f of files.filter(f => /\.(html|js|css)$/.test(f))) {
  for (const [, name] of readFileSync(join(out, f), 'utf8').matchAll(/(?:static|\.\.)\/((?:chunks|media)\/[\w.~-]+\.\w+)/g)) missing.add(`_next/static/${name}`);
}
files.forEach(f => missing.delete(f));
if (missing.size) throw Error(`Not in the build: ${[...missing].join(', ')}`);
if (files.length < 15) throw Error(`Only ${files.length} files in the build. That can't be the whole app.`);

const hash = createHash('sha256'), sw = readFileSync(join(import.meta.dirname, '../public/sw.js'), 'utf8');
hash.update(sw);
for (const f of files) hash.update(f).update(readFileSync(join(out, f)));
const version = hash.digest('hex').slice(0, 12), list = files.map(f => (f === 'index.html' ? './' : f));
const done = sw.replace("VERSION = 'dev'", `VERSION = '${version}'`).replace('FILES = []', () => `FILES = ${JSON.stringify(list)}`);
if (!done.includes(version) || !done.includes('"./"')) throw Error('public/sw.js has changed: VERSION or FILES was not found.');
writeFileSync(join(out, 'sw.js'), done);
console.log(`sw.js: version ${version}, ${list.length} files`);
