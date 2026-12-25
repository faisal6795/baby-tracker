import test from 'node:test';
import assert from 'node:assert/strict';
import { toData, changes, newest } from '../src/lib/records.ts';

test('records become lists, newest first, without deleted ones', () => {
  const d = toData(new Map([
    ['a', { list: 'entries', type: 'bath', start: 1 }], ['b', { list: 'entries', type: 'diaper', kind: 'wet', start: 2 }], ['c', { list: 'entries', start: 3, deleted: true }],
    ['w6', { list: 'visits', given: 5 }], ['settings', { list: 'settings', name: 'X', dob: '2026-12-02', people: { u1: 'A', u2: 'B' } }],
  ]), 'u2');
  assert.deepEqual(d.entries.map(e => e.id), ['b', 'a']);
  assert.equal(d.entries[0].kind, 'wet');
  assert.deepEqual([d.visits[0].id, d.settings.me, d.settings.dob], ['w6', 'B', +new Date(2026, 11, 2)]);
});

test('a note saved from an old screen does not restart a sleep the other phone ended', () => {
  const opened = { id: 's', type: 'sleep', start: 1, end: null, note: '' }, server = { ...opened, end: 9 };
  const sent = changes(opened, { ...opened, note: 'hi' });
  assert.deepEqual(sent, { note: 'hi' });
  assert.deepEqual({ ...server, ...sent }, { ...server, note: 'hi' });
});

test('undefined is never sent, and an unchanged item sends nothing', () => {
  assert.deepEqual(changes({ a: 1 }, { id: 'x', a: 1, due: undefined }), {});
  assert.deepEqual(changes({ end: 5 }, { end: null }), { end: null });
});

test('the mark only moves forward', () => assert.deepEqual([newest(5, [0, 3]), newest(5, [7, 6]), newest(0, [])], [5, 7, 0]));
