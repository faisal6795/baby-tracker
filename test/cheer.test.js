import test from 'node:test';
import assert from 'node:assert/strict';
import { WORDS, isTime, pick } from '../src/lib/cheer.ts';

test('kind words come every 3rd time, or later if they had to wait', () => {
  assert.deepEqual([1, 2, 3, 4].map(isTime), [false, false, true, true]);
});
test('the words fit the moment, and differ from last time', () => {
  const all = c => new Set([...Array(100).keys()].map(i => pick(c, 'heart', i / 100).id));
  const day = all({ name: 'X', night: false, feeds: 2 }), night = all({ name: 'X', night: true, feeds: 9 });
  assert.deepEqual([...day].sort(), ['bears', 'cup', 'flower', 'sun']);
  assert.deepEqual([...night].sort(), ['bears', 'cup', 'flower', 'milk', 'moon']);
  for (const w of WORDS) assert.doesNotMatch(w.title({ name: 'X', feeds: 9 }) + w.text({ name: 'X' }), /mother|mum|father/i); // everyone sees them
  for (const w of WORDS) assert.doesNotMatch(w.title({ name: 'X', feeds: 9 }) + w.text({ name: 'X' }), /undefined|NaN/);
});
