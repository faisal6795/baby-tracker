// Writes firestore.rules (kept out of Git) from firestore.rules.example and the user IDs in .env.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..'), target = process.argv[2] ?? join(root, 'firestore.rules');
const ids = (process.env.FIREBASE_PARENT_UIDS ?? '').split(',').map(id => id.trim());
// Wrong IDs would lock the parents out of their own log.
if (!ids.every(id => /^\w+$/.test(id))) throw Error('FIREBASE_PARENT_UIDS in .env is empty or not a list of user IDs. Nothing was written.');
writeFileSync(target, readFileSync(join(root, 'firestore.rules.example'), 'utf8').replace(/\[.*\]/, `[${ids.map(id => `'${id}'`).join(', ')}]`));
