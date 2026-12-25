// The glass pill of a switch or the tab bar: it slides from the old choice to the new one, stretching a little on the way, and it can be dragged.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { move } from '../../lib/motion.ts';

const chosen = (bar: Element) => bar.querySelector<HTMLElement>('[aria-pressed=true], [aria-selected=true]');
const spot = (b: HTMLElement) => b.offsetLeft + (parseFloat(b.style.getPropertyValue('--dx')) || 0);
function slide(on: HTMLElement, from: number) {
  const by = from - on.offsetLeft;
  if (by) move(on, [{ transform: `translateX(${by}px)` }, { transform: `translateX(${by * .4}px) scale(1.1, .94)`, offset: .35 }, { transform: 'none' }], 300, { pseudoElement: '::before' });
}
const nearest = (on: HTMLElement, dx: number) => ([...on.parentElement!.children] as HTMLElement[])
  .reduce((a, b) => (Math.abs(b.offsetLeft - on.offsetLeft - dx) < Math.abs(a.offsetLeft - on.offsetLeft - dx) ? b : a));

// `now` is what the switch should show. Draw what comes back: under a finger that holds the pill, nothing changes until it lets go.
export function usePill<T>(now: T) {
  const bar = useRef<HTMLDivElement>(null), on = useRef<HTMLElement>(null), before = useRef(now), [held, hold] = useState(false);

  useLayoutEffect(() => {
    if (!held) before.current = now;
    const was = on.current;
    on.current = chosen(bar.current!);
    if (!was || !on.current || was === on.current) return;
    const from = spot(was);
    was.style.removeProperty('--dx');
    slide(on.current, from);
  });

  useEffect(() => {
    const stop = new AbortController(), { signal } = stop;
    let grab: { on: HTMLElement; x: number; dx: number; held?: boolean } | null = null;
    const letGo = (ev: PointerEvent) => {
      if (!grab || !ev.isPrimary) return;
      const { on, held, dx } = grab, box = on.parentElement!, at = on.offsetLeft + dx, near = nearest(on, dx); grab = null;
      if (!held) return;
      box.classList.remove('held', 'over');
      flushSync(() => { hold(false); if (ev.type === 'pointerup' && near !== on) near.click(); });
      if (on === chosen(box)) { on.style.removeProperty('--dx'); slide(on, at); } // nothing was changed
    };
    addEventListener('pointerdown', ev => {
      if (!ev.isPrimary) return;
      letGo(ev); // the last finger never reported lifting: its pill goes back
      const on = chosen(bar.current!);
      if (on?.contains(ev.target as Node)) grab = { on, x: ev.clientX, dx: 0 };
    }, { signal });
    addEventListener('pointermove', ev => {
      if (!grab || !ev.isPrimary) return;
      const { on } = grab, box = on.parentElement!, all = [...box.children] as HTMLElement[], dx = ev.clientX - grab.x;
      if (!grab.held && Math.abs(dx) < 6) return;
      if (!grab.held) { grab.held = true; hold(true); box.classList.add('held'); }
      grab.dx = Math.max(all[0].offsetLeft - on.offsetLeft, Math.min(all.at(-1)!.offsetLeft - on.offsetLeft, dx));
      on.style.setProperty('--dx', `${grab.dx}px`); box.classList.toggle('over', nearest(on, grab.dx) !== on);
    }, { signal });
    addEventListener('pointerup', letGo, { signal });
    addEventListener('pointercancel', letGo, { signal });
    return () => stop.abort();
  }, []);

  return [bar, held ? before.current : now] as const;
}
