import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysIn, diff, N, NUMBERS, period, T } from '../src/lib/periods.ts';

const at = (y, m, d, h = 0, min = 0) => +new Date(y, m - 1, d, h, min);
const span = ({ from, to, name }) => [new Date(from).toDateString(), new Date(to).toDateString(), name];

test('a week starts on Sunday, also when today is a Sunday or a Saturday', () => {
  assert.deepEqual(span(period('week', 0, at(2026, 12, 26, 23, 59))), ['Sun Dec 20 2026', 'Sun Dec 27 2026', '20 Dec to 26 Dec']);
  assert.deepEqual(span(period('week', 0, at(2026, 12, 27))), ['Sun Dec 27 2026', 'Sun Jan 03 2027', '27 Dec to 2 Jan']);
  assert.deepEqual(span(period('week', 1, at(2027, 1, 1, 13))), ['Sun Dec 20 2026', 'Sun Dec 27 2026', '20 Dec to 26 Dec']);
});
test('a month runs from the 1st to the 1st, whatever today’s date is', () => {
  assert.deepEqual(span(period('month', 0, at(2027, 1, 1))), ['Fri Jan 01 2027', 'Mon Feb 01 2027', 'January 2027']);
  assert.deepEqual(span(period('month', 1, at(2027, 1, 31, 12))), ['Tue Dec 01 2026', 'Fri Jan 01 2027', 'December 2026']);
  assert.deepEqual(span(period('month', 1, at(2027, 3, 31, 12))), ['Mon Feb 01 2027', 'Mon Mar 01 2027', 'February 2027']); // no 31 February
  assert.deepEqual(span(period('month', 13, at(2027, 1, 15))), ['Mon Dec 01 2025', 'Thu Jan 01 2026', 'December 2025']);
});
test('a day goes back over the new year, and only today is called Today', () => {
  assert.deepEqual(span(period('day', 0, at(2027, 1, 1, 0, 5))), ['Fri Jan 01 2027', 'Sat Jan 02 2027', 'Today']);
  const { from, to, name } = period('day', 1, at(2027, 1, 1, 0, 5));
  assert.deepEqual([from, to], [at(2026, 12, 31), at(2027, 1, 1)]); assert.match(name, /31 Dec/);
});
test('periods follow each other without a gap', () => {
  for (const range of ['day', 'week', 'month']) for (let back = 0; back < 30; back++) assert.equal(period(range, back + 1, at(2027, 1, 31, 9)).to, period(range, back, at(2027, 1, 31, 9)).from);
});
test('daysIn gives one entry per day, and a sleep past midnight counts on both', () => {
  const now = at(2027, 1, 2, 12), entries = [
    { id: 'c', type: 'feed', mode: 'bottle', ml: 60, start: at(2027, 1, 1, 0, 0), end: at(2027, 1, 1, 0, 10) },
    { id: 'b', type: 'sleep', start: at(2026, 12, 31, 23), end: at(2027, 1, 1, 2) },
    { id: 'a', type: 'diaper', kind: 'wet', start: at(2026, 12, 31, 23, 59) },
  ];
  const december = daysIn(entries, period('month', 1, now), now), january = daysIn(entries, period('month', 0, now), now);
  assert.deepEqual([december.length, january.length, daysIn(entries, period('week', 0, now), now).length], [31, 31, 7]);
  assert.deepEqual([december[30].sleep, december[30].diapers, december[30].feeds, december[30].longest], [36e5, 1, 0, 3 * 36e5]);
  assert.deepEqual([january[0].sleep, january[0].diapers, january[0].feeds, january[0].bottle, january[0].longest], [2 * 36e5, 0, 1, 60, 0]);
  assert.ok(january.slice(1).every(d => !d.any && !d.sleep));
});
test('differences read as words, and nothing worth naming is "Same"', () => {
  assert.equal(diff(9 * 36e5, 8.5 * 36e5, T), '30 min more');
  assert.equal(diff(3, 5, N), '2 less');
  assert.equal(diff(5.02, 5, N), 'Same');
  assert.equal(diff(36e5, 36e5 + 2e4, T), 'Same');
  assert.equal(new Set(NUMBERS.map(([, key]) => key)).size, 15);
});
