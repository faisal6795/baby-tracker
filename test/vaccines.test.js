import test from 'node:test';
import assert from 'node:assert/strict';
import { schedule } from '../src/lib/vaccines.ts';

const d = (y, m, day) => +new Date(y, m - 1, day), dob = d(2026, 12, 2);
const due = (saved, id) => schedule(dob, saved).find(v => v.id === id).due;

test('on time: dates come from the date of birth', () => {
  assert.deepEqual(['w6', 'w10', 'w14', 'm7'].map(id => due([], id)), [d(2027, 1, 13), d(2027, 2, 10), d(2027, 3, 10), d(2027, 7, 2)]);
});
test('a visit given late pushes the next ones to 4 weeks apart', () => {
  const late = [{ id: 'w6', given: d(2027, 1, 27) + 12 * 36e5 }];
  assert.equal(due(late, 'w10'), d(2027, 2, 24));
  assert.equal(due(late, 'w14'), d(2027, 3, 24));
  assert.equal(due(late, 'm6'), d(2027, 6, 2));
});
test('given early or on time does not pull later dates forward', () => {
  assert.equal(due([{ id: 'w6', given: d(2027, 1, 13) }], 'w10'), d(2027, 2, 10));
  assert.equal(due([{ id: 'w6', given: d(2027, 1, 11) }], 'w10'), d(2027, 2, 10));
});
test('a date you set yourself wins', () => {
  assert.equal(due([{ id: 'w6', given: d(2027, 1, 27) }, { id: 'w10', due: d(2027, 2, 21) }], 'w10'), d(2027, 2, 21));
});
test('flu repeats every year until age 5, and visits stay in date order', () => {
  const s = schedule(dob, []);
  assert.equal(s.filter(v => v.list.includes('Yearly flu')).length, 4);
  assert.ok(s.every((v, i) => !i || v.due >= s[i - 1].due));
});
