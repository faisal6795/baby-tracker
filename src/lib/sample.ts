// Made-up entries for the design preview. Not real records.
import { MIN, HOUR, dayStart, addDays } from './stats.ts';
import type { Entry, Side } from './types.ts';

export function sample(now: number) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const between = (a: number, b: number) => Math.round(a + rnd() * (b - a));
  const who = () => (rnd() < 0.45 ? 'You' : 'Mama');
  const entries: Entry[] = [];
  const add = (e: Omit<Entry, 'id'>) => { if (e.start < now) entries.push({ id: `s${entries.length}`, note: '', by: who(), ...e }); };
  const dob = addDays(dayStart(now), -24);
  const asleepSince = now - 42 * MIN;
  let t = addDays(dob, 1) + 6 * HOUR, side: Side = 'L';

  while (t < asleepSince - 60 * MIN) {
    const h = new Date(t).getHours(), night = h >= 20 || h < 6, close = h >= 18 && h < 21 && new Date(t).getDate() % 3 > 0; // on two evenings of three, short naps and many feeds
    if (!night && !close && rnd() < 0.18) {
      const ml = between(4, 8) * 10;
      add({ type: 'feed', mode: 'bottle', start: t, end: t + 15 * MIN, ml });
      t += 15 * MIN;
    } else {
      const a = between(7, 16) * 60, b = rnd() < 0.7 ? between(4, 12) * 60 : 0, first: Side = side;
      const last = b ? (side === 'L' ? 'R' : 'L') : side;
      add({ type: 'feed', mode: 'breast', start: t, end: t + (a + b) * 1000, left: first === 'L' ? a : b, right: first === 'R' ? a : b, first, side: last, runFrom: null });
      side = first === 'L' ? 'R' : 'L';
      t += (a + b) * 1000;
    }
    if (rnd() < 0.8) add({ type: 'diaper', start: t + 3 * MIN, kind: (['wet', 'wet', 'dirty', 'both'] as const)[between(0, 3)] });
    t += between(8, night || close ? 14 : 40) * MIN;
    const end = Math.min(t + (close ? between(15, 30) : between(night ? 100 : 45, night ? 190 : 115)) * MIN, asleepSince - 45 * MIN);
    if (end > t) { add({ type: 'sleep', start: t, end }); t = end; }
    t += between(3, 10) * MIN;
  }
  const f = asleepSince - 32 * MIN;
  add({ type: 'feed', mode: 'breast', start: f, end: f + 22 * MIN, left: 14 * 60, right: 8 * 60, first: 'L', side: 'R', runFrom: null, note: 'Latched well', by: 'Mama' });
  add({ type: 'diaper', start: f + 25 * MIN, kind: 'wet', by: 'You' });
  add({ type: 'sleep', start: asleepSince, end: null, by: 'You' });

  for (let d = addDays(dob, 1), i = 1; d <= dayStart(now); d = addDays(d, 1), i++) {
    if (i >= 4 && i !== 11 && d !== dayStart(now)) add({ type: 'vitd', start: d + 9 * HOUR + between(0, 50) * MIN, dose: '400 IU' });
    if (i >= 5) for (const h of [11, 17]) add({ type: 'pump', start: d + h * HOUR + between(0, 40) * MIN, ml: between(3, 9) * 10, minutes: between(12, 20), by: 'Mama' });
    if (i >= 7) add({ type: 'tummy', start: d + 10 * HOUR + between(0, 50) * MIN, minutes: between(2, 6) });
    if (i % 3 === 0) add({ type: 'bath', start: d + 18 * HOUR });
  }
  [[1, 3.2, 50, 34.5], [4, 3.05], [9, 3.25], [15, 3.6, 51.5, 35.4], [20, 3.85]].forEach(([n, kg, cm, head]) =>
    add({ type: 'growth', start: addDays(dob, n) + 12 * HOUR, kg, cm, head }));
  add({ type: 'med', start: addDays(dayStart(now), -1) + 20 * HOUR, name: 'Saline nose drops', dose: '1 drop each side', note: 'Blocked nose before bed' });

  entries.sort((a, b) => b.start - a.start);
  return {
    settings: { name: 'Noor', dob, vitd: '400 IU', me: 'You' },
    entries,
    appointments: [{ id: 'a1', title: 'Newborn check-up', start: addDays(dayStart(now), 5) + 11 * HOUR, place: 'Children’s clinic', note: 'Ask about the blocked nose at night' }],
    visits: [], // { id, due, given, note } overrides for the IAP visits
  };
}
