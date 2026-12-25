import test from 'node:test';
import assert from 'node:assert/strict';
import { tapSide, finishFeed, readEntry, local } from '../src/lib/entries.ts';
import { nextSide } from '../src/lib/stats.ts';

const at = (d, h, m = 0, s = 0) => +new Date(2026, 11, d, h, m, s);
const now = at(20, 12), ctx = { now, dob: at(2, 0) };
const read = (draft, values) => readEntry(draft, values, ctx);

test('feed timer: start, switch, pause, resume, finish', () => {
  let f = tapSide(null, 'L', now, 'You');
  f = tapSide(f, 'R', now + 60e3);            // left 60 s
  f = tapSide(f, 'R', now + 90e3);            // right 30 s, paused
  assert.deepEqual([f.left, f.right, f.runFrom], [60, 30, null]);
  f = tapSide(f, 'R', now + 600e3);           // the pause does not count
  f = finishFeed(f, now + 610e3);
  assert.deepEqual([f.left, f.right, f.first, f.end, f.runFrom], [60, 40, 'L', now + 610e3, null]);
});

test('following the suggested side alternates even when both are used', () => {
  const list = [], starts = [];
  for (let i = 0; i < 4; i++) {
    const s = nextSide(list) ?? 'L', t = now + i * 36e5;
    starts.push(s);
    list.push(finishFeed(tapSide(tapSide(null, s, t), s === 'L' ? 'R' : 'L', t + 6e4), t + 12e4));
  }
  assert.equal(starts.join(''), 'LRLR');
});

test('adding a note keeps the exact times, even under a minute', () => {
  const s = { id: 'a', type: 'sleep', start: at(20, 9, 0, 5), end: at(20, 9, 0, 45) };
  const { entry } = read(s, { start: local(s.start), end: local(s.end), note: ' hi ' });
  assert.deepEqual([entry.start, entry.end, entry.note], [s.start, s.end, 'hi']);
});

test('sleep limits', () => {
  const s = { type: 'sleep', start: null, end: now };
  const err = (a, b) => read(s, { start: local(a), end: local(b) }).error;
  assert.match(err(at(20, 9), at(20, 9)), /after falling asleep/);
  assert.equal(err(at(19, 20), at(20, 12)), undefined);          // exactly 16 h
  assert.match(err(at(19, 19, 59), at(20, 12)), /Check the dates/);
  assert.match(err(at(20, 9), at(20, 13)), /future/);
});

test('dates before birth and in the future are refused', () => {
  const b = { type: 'bath', start: now };
  assert.match(read(b, { start: '2025-12-20T10:00' }).error, /date of birth/);
  assert.equal(read(b, { start: '2026-12-02T00:00' }).error, undefined);
  assert.match(read(b, { start: local(now + 5 * 6e4) }).error, /future/);
  assert.match(read(b, { start: '' }).error, /time/);
});

test('blank names and doses are refused', () => {
  assert.match(read({ type: 'med', start: now }, { name: '  ', dose: '1' }).error, /name/);
  assert.match(read({ type: 'med', start: now }, { name: 'x', dose: ' ' }).error, /dose/);
  assert.match(read({ type: 'vitd', start: now }, { dose: ' ' }).error, /dose/);
});

test('past feeds: minutes, first side, and not ending in the future', () => {
  const d = { type: 'feed', mode: 'breast', left: 0, right: 0, first: 'L', start: now - 20 * 6e4, end: now };
  assert.match(read(d, { left: '0', right: '0' }).error, /at least one side/);
  assert.match(read(d, { left: '90', right: '0' }).error, /still be going/);
  assert.equal(read(d, { left: '0', right: '10' }).entry.first, 'R');
  const { entry } = read(d, { left: '5', right: '10', first: 'R' });
  assert.deepEqual([entry.first, entry.left, entry.right, entry.end], ['R', 300, 600, d.start + 900e3]);
});

test('editing the note of a running feed does not touch its timer', () => {
  const f = tapSide(null, 'L', now - 6e5, 'You');
  const { entry } = read({ ...f, id: 'r' }, { start: local(f.start), note: 'ok' });
  assert.deepEqual([entry.left, entry.right, entry.runFrom, entry.end], [0, 0, now - 6e5, null]);
});

test('entries from the previous app: a note adds no details, details can be added', () => {
  const t = at(20, 9), f = { id: 'f', type: 'feed', start: t, end: t, note: '', by: '' }, d = { id: 'd', type: 'diaper', start: t, note: '', by: '' };
  assert.deepEqual(read(f, { start: local(t), note: 'ok' }), { entry: { ...f, note: 'ok' } });
  assert.deepEqual(read(d, { start: local(t), note: 'ok' }), { entry: { ...d, note: 'ok' } });
  assert.equal(read(d, { start: local(t), kind: 'wet' }).entry.kind, 'wet');
  const { entry } = read({ ...f, mode: 'breast', left: 0, right: 0, first: 'L' }, { left: '5', right: '0', first: 'L' });
  assert.deepEqual([entry.left, entry.right, entry.end], [300, 0, t + 300e3]);
  assert.equal(read({ ...f, mode: 'bottle', ml: 60 }, { ml: '45' }).entry.ml, 45);
});

test('a note needs text', () => {
  assert.match(read({ type: 'note', start: now }, { note: '  ' }).error, /Write/);
  assert.equal(read({ type: 'note', start: now }, { note: ' smiled ' }).entry.note, 'smiled');
});
