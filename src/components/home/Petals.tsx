import type { CSSProperties } from 'react';
import { plural } from '../../lib/format.ts';
import { dayStart, dur, HOUR, type lastDay } from '../../lib/stats.ts';

const CLOCK: [number, string][] = [[0, '12am'], [.25, '6am'], [.5, '12pm'], [.75, '6pm']];
const at = (f: number, r: number) => { const a = (f * 360 - 90) * Math.PI / 180; return [(170 + r * Math.cos(a)).toFixed(1), (170 + r * Math.sin(a)).toFixed(1)]; };

function Petal({ h, r, is = '' }: { h: number; r: number; is?: string }) {
  const [x1, y1] = at((h + .5) / 24, 84), [x2, y2] = at((h + .5) / 24, r);
  return <line x1={x1} y1={y1} x2={x2} y2={y2} className={`petal ${is}`} pathLength="1" style={{ '--i': h } as CSSProperties} />;
}

// The last 24 hours as petals on a clock face: midnight at the top, clockwise. Each fills with the share of that hour slept; feeds are dots around them.
export function Petals({ day, now }: { day: ReturnType<typeof lastDay>; now: number }) {
  const time = (now - dayStart(now)) / (24 * HOUR), here = Math.floor(time * 24), marks: [number, string, string?][] = [...CLOCK];
  // The outline shows the hour we are in; the word is left out where it would touch a clock time.
  if (CLOCK.every(([f]) => Math.abs(((time - f + 1.5) % 1) - .5) > .045)) marks.push([time, 'Now', 'now']);
  return <svg viewBox="0 8 340 324" className="petals" role="img" aria-label={`${dur(day.sleep)} asleep and ${plural(day.feeds.length, 'feed')} in the last 24 hours, on a clock face with one petal for each hour`}>
    <Petal h={here} r={118} is="here" /><Petal h={here} r={118} is="gap" />
    {/* The rounded ends add 14 to a petal, so they are taken off its length: half an hour fills half. */}
    {day.hours.map((v, h) => [<Petal key={h} h={h} r={118} />, v > .04 && <Petal key={`slept${h}`} h={h} r={84 + Math.max(.1, v * 48 - 14)} is="slept" />])}
    {day.feeds.map((f, i) => { const [x, y] = at(f, 134); return <circle key={i} cx={x} cy={y} r="4" />; })}
    {marks.map(([f, text, is]) => { const [x, y] = at(f, 152); return <text key={text} x={x} y={+y + 4} textAnchor="middle" className={is}>{text}</text>; })}
  </svg>;
}
