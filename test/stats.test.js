import test from 'node:test';
import assert from 'node:assert/strict';
import { MIN, weekStart, lastDay, within } from '../src/lib/stats.ts';
import { sample } from '../src/lib/sample.ts';
import { breastFeeds, clusters, usualCluster, lastWake, until, hours, daysBetween, sleepSpans, summarise, average, nextSide, dueDate, dur, sideSeconds, HOUR, addDays } from '../src/lib/stats.ts';

const at = (d, h, m = 0) => +new Date(2026, 11, d, h, m);
const now = at(20, 12);

test('sleep across midnight is split between the two days', () => {
  const e = [{ type: 'sleep', start: at(10, 22), end: at(11, 3) }];
  assert.equal(summarise(e, at(10, 0), now).sleep, 2 * HOUR);
  assert.equal(summarise(e, at(11, 0), now).sleep, 3 * HOUR);
  assert.equal(summarise(e, at(10, 0), now).longest, 5 * HOUR);
});

test('the same nap logged on both phones counts once', () => {
  const e = [{ type: 'sleep', start: at(10, 13), end: at(10, 15) }, { type: 'sleep', start: at(10, 14), end: at(10, 16) }];
  assert.deepEqual(sleepSpans(e, at(10, 0), at(11, 0), now), [[at(10, 13), at(10, 16)]]);
});

test('night and nap add up, split at 7', () => {
  const s = summarise([{ type: 'sleep', start: at(10, 6), end: at(10, 9) }, { type: 'sleep', start: at(10, 18), end: at(10, 20) }], at(10, 0), now);
  assert.equal(s.night, 2 * HOUR);
  assert.equal(s.nap, 3 * HOUR);
});

test('a running sleep counts up to now', () => {
  assert.equal(summarise([{ type: 'sleep', start: at(20, 11), end: null }], at(20, 0), now).sleep, HOUR);
});

test('pumped milk and bottles stay separate', () => {
  const s = summarise([{ type: 'pump', start: at(10, 9), ml: 80 }, { type: 'feed', mode: 'bottle', start: at(10, 10), ml: 60 }], at(10, 0), now);
  assert.deepEqual([s.pumped, s.bottle, s.feeds], [80, 60, 1]);
});

test('a running feed timer adds to the active side only', () => {
  assert.deepEqual(sideSeconds({ left: 60, right: 10, side: 'R', runFrom: now - 5000 }, now), { L: 60, R: 15 });
});

test('averages leave out today and empty days', () => {
  const d = [{ day: 1, any: true, x: 10 }, { day: 2, any: false, x: 0 }, { day: 3, any: true, x: 2 }];
  assert.equal(average(d, 'x', 3), 10);
  assert.equal(average([d[2]], 'x', 3), 2);
  assert.equal(average([], 'x', 3), null);
});

test('next side is the opposite of the one the last feed started on, ignoring bottles', () => {
  assert.equal(nextSide([{ type: 'feed', mode: 'breast', start: 1, first: 'L', side: 'R' }, { type: 'feed', mode: 'bottle', start: 2 }]), 'R');
  assert.equal(nextSide([]), null);
});

test('vaccine dates from the date of birth', () => {
  const dob = at(2, 0);
  assert.equal(dueDate(dob, { w: 6 }), +new Date(2027, 0, 13));
  assert.equal(dueDate(dob, { w: 10 }), +new Date(2027, 1, 10));
  assert.equal(dueDate(dob, { w: 14 }), +new Date(2027, 2, 10));
  assert.equal(dueDate(dob, { m: 9 }), +new Date(2027, 8, 2));
  assert.equal(dueDate(+new Date(2026, 7, 31), { m: 6 }), +new Date(2027, 1, 28));
});

test('durations', () => {
  assert.equal(dur(42 * 6e4), '42 min');
  assert.equal(dur(105 * 6e4), '1h 45m');
  assert.equal(dur(2 * HOUR), '2h');
  assert.equal(addDays(at(31, 0), 1), +new Date(2027, 0, 1));
});

const nap = (a, b) => ({ type: 'sleep', start: a, end: b });
test('longest sleep joins overlaps and keeps time past midnight', () => {
  assert.equal(summarise([nap(at(10, 13), at(10, 15)), nap(at(10, 14), at(10, 16))], at(10, 0), now).longest, 3 * HOUR);
  assert.equal(summarise([nap(at(10, 22), at(11, 3))], at(11, 0), now).longest, 0);
});
test('awake time counts from the last sleep to end', () => {
  assert.equal(lastWake([nap(at(10, 13), at(10, 16)), nap(at(10, 14), at(10, 15)), nap(at(10, 17), null)]), at(10, 16));
  assert.equal(lastWake([]), null);
});
test('a day up to a given time cuts sleeps and drops later entries', () => {
  const s = summarise(until([nap(at(10, 10), at(10, 14)), { type: 'feed', start: at(10, 13) }], at(10, 12)), at(10, 0), at(10, 12));
  assert.deepEqual([s.sleep, s.feeds], [2 * HOUR, 0]);
});
test('hours: share asleep and feeds begun', () => {
  const h = hours([nap(at(10, 13, 30), at(10, 15)), { type: 'feed', start: at(10, 13) }], at(10, 0), now);
  assert.deepEqual([h[12].sleep, h[13].sleep, h[14].sleep, h[15].sleep, h[13].feeds, h.length], [0, .5, 1, 0, 1, 24]);
});
test('days between dates', () => assert.equal(daysBetween(at(2, 23), at(25, 1)), 23));
test('entries without details are counted but never guessed', () => {
  const s = summarise([{ type: 'feed', start: at(10, 9), end: at(10, 9) }, { type: 'diaper', start: at(10, 9) }, { type: 'diaper', start: at(10, 9), kind: 'both' }], at(10, 0), now);
  assert.deepEqual([s.feeds, s.left, s.bottle, s.diapers, s.wet, s.dirty, s.unnoted], [1, 0, 0, 2, 0, 1, 1]);
  assert.equal(nextSide([{ type: 'feed', start: at(10, 9) }]), null);
});
test('weeks start on Sunday, and a lone note is not a day of data', () => {
  const sunday = +new Date(2026, 11, 20);
  assert.deepEqual([weekStart(sunday), weekStart(+new Date(2026, 11, 24, 15)), weekStart(+new Date(2026, 11, 26, 23, 59))], [sunday, sunday, sunday]);
  assert.equal(weekStart(+new Date(2027, 0, 1)), +new Date(2026, 11, 27));
  assert.equal(summarise([{ type: 'note', start: at(10, 9), note: 'x' }], at(10, 0), now).any, false);
});
test('the last 24 hours on a clock face: hours add up to the total, older time is left out', () => {
  const half = now + 30 * MIN, d = lastDay([nap(at(19, 10), at(19, 13)), nap(at(20, 11, 30), null), { type: 'feed', start: at(19, 11) }, { type: 'feed', start: at(19, 18) }], half);
  assert.equal(d.sleep, 1.5 * HOUR);
  assert.deepEqual([d.hours[11], d.hours[12], d.hours[13], d.hours.reduce((a, b) => a + b)], [0.5, 1, 0, 1.5]); // 12 to 1: half from today, half from yesterday
  assert.deepEqual(d.feeds, [0.75]);
});

test('charts read only the entries near their days and get the same numbers', () => {
  const now = +new Date(2027, 1, 20, 12);
  // One made-up log is 24 days long, so three follow each other. Only the newest may have a sleep that is still running.
  const entries = [0, 24, 48].flatMap(n => sample(addDays(now, -n)).entries.filter(e => !n || e.end !== null));
  entries.push({ type: 'sleep', start: +new Date(2027, 0, 8, 20), end: +new Date(2027, 0, 11, 6) }); // starts long before the week
  const from = +new Date(2027, 0, 10);
  // Two logs of one night at the end of the week; the second begins after midnight.
  entries.push({ type: 'sleep', start: +new Date(2027, 0, 16, 23), end: +new Date(2027, 0, 17, 5) }, { type: 'sleep', start: +new Date(2027, 0, 17, 4), end: +new Date(2027, 0, 17, 9) });
  const near = within(entries, from, addDays(from, 7), now);
  assert.ok(near.length < entries.length / 5);
  for (let i = 0; i < 7; i++) {
    const d = addDays(from, i);
    assert.deepEqual([summarise(near, d, now), hours(near, d, now)], [summarise(entries, d, now), hours(entries, d, now)]);
  }
});

const fed = (start, minutes = 10, more = {}) => ({ type: 'feed', mode: 'breast', start, end: start + minutes * 6e4, ...more });
const found = (entries, t = now) => clusters(breastFeeds(entries, t)).map(c => [c.from, c.to, c.starts.length]);
test('cluster feeding: three breast feeds in a row, each within an hour and a half', () => {
  const three = [fed(at(10, 18)), fed(at(10, 19, 30)), fed(at(10, 21))];
  assert.deepEqual(found(three), [[at(10, 18), at(10, 21, 10), 3]]);
  assert.deepEqual(found([...three].reverse()), found(three)); // the log has the newest first
  assert.deepEqual(found([fed(at(10, 18)), fed(at(10, 19, 30)), fed(at(10, 21, 1))]), []); // a minute too late
  assert.deepEqual(found(three.slice(1)), []);
  assert.deepEqual(found([three[0], { ...three[1], mode: 'bottle' }, three[2]]), []);
  assert.deepEqual(found([fed(at(10, 22, 30)), fed(at(10, 23, 30)), fed(at(11, 0, 30))]), [[at(10, 22, 30), at(11, 0, 40), 3]]);
  assert.deepEqual(found([]), []);
});
test('cluster feeding: two sides saved as two entries are one feed, and old feeds count', () => {
  assert.deepEqual(found([fed(at(10, 18)), fed(at(10, 18, 15)), fed(at(10, 19))]), []);
  const old = [18, 19, 20].map(h => ({ type: 'feed', start: at(10, h), end: at(10, h) }));
  assert.deepEqual(found(old), [[at(10, 18), at(10, 20), 3]]);
});
test('cluster feeding: the usual hours, also past midnight', () => {
  const evening = d => ({ from: at(d, 18), to: at(d, 21), starts: [] }), late = d => ({ from: at(d, 23), to: at(d + 1, 2), starts: [] });
  assert.deepEqual(usualCluster([evening(10), evening(11), { from: at(12, 9), to: at(12, 11), starts: [] }]), { from: 18, to: 21, days: 2 });
  assert.deepEqual(usualCluster([late(10), late(11), evening(12)]), { from: 23, to: 2, days: 2 });
});
