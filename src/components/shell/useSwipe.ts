// Swipe between tabs. The page follows the finger, with the next page beside it. Up and down scrolling stays with the browser (touch-action in the CSS).
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { move } from '../../lib/motion.ts';
import { useLog } from '../../store/log.ts';
import { historyAt, openTab, view } from '../../store/navigate.ts';
import { TABS, useUi, type Tab } from '../../store/ui.ts';

interface Swipe { id: number; x: number; y: number; t: number; left: number; width: number; dx: number; on?: boolean; done?: boolean; dir?: 1 | -1; next?: Tab; page?: HTMLElement | null }
let swipe: Swipe | null = null, swiped = false;
export const swiping = () => !!swipe?.on;

const shift = (x: number) => `translateX(${x}px)`;
function place(s: Swipe, dx: number) {
  view().style.transform = shift(dx);
  if (s.page) s.page.style.transform = shift(dx + s.dir! * s.width);
}

// Gives the tab whose page has to be drawn beside the current one.
export function useSwipe() {
  const [beside, setBeside] = useState<Tab | null>(null);
  useEffect(() => {
    const stop = new AbortController(), { signal } = stop;
    const show = (t: Tab | null) => flushSync(() => setBeside(t));

    addEventListener('pointerdown', ev => {
      const on = ev.target as Element;
      if (ev.pointerType === 'mouse' || !ev.isPrimary || swipe?.done || useLog.getState().gate || ev.clientX < 16 || !on.closest('#view') || on.closest('.seg, .scroll')) return; // the very edge belongs to the browser
      const page = view();
      if (swipe) { show(null); page.style.transform = ''; swiped = false; } // the last finger never reported lifting
      swipe = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: ev.timeStamp, left: page.offsetLeft, width: page.offsetWidth, dx: 0 };
    }, { signal });

    addEventListener('pointermove', ev => {
      const s = swipe;
      if (!s || ev.pointerId !== s.id || s.done || useLog.getState().gate) return;
      const dx = ev.clientX - s.x, dy = ev.clientY - s.y;
      if (!s.on) {
        if (Math.hypot(dx, dy) < 10) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.2) { swipe = null; return; }
        s.on = true; swiped = true;
      }
      const dir = dx < 0 ? 1 : -1;
      if (dir !== s.dir) {
        s.dir = dir; s.next = TABS[TABS.indexOf(useUi.getState().tab) + dir];
        show(s.next ?? null);
        s.page = document.querySelector<HTMLElement>('.peek');
        if (s.page) Object.assign(s.page.style, { left: `${s.left}px`, width: `${s.width}px` });
        if (s.page && s.next === 'history') s.page.scrollTop = historyAt();
      }
      s.dx = dx; place(s, s.next ? dx : dx / 4); // nothing further that way: resist
    }, { signal });

    const end = (ev: PointerEvent) => {
      const s = swipe;
      if (!s || ev.pointerId !== s.id || s.done) return;
      setTimeout(() => { swiped = false; }, 50); // the click, if any, follows at once
      if (!s.on || useLog.getState().gate) { swipe = null; return show(null); }
      s.done = true;
      const { dx, next, page, width } = s, by = s.dir! * width, far = Math.abs(dx), fast = far / Math.max(1, ev.timeStamp - s.t) > 0.4;
      const go = ev.type === 'pointerup' && next && (far > width * 0.3 || (fast && far > 30)), to = go ? -by : 0, from = next ? dx : dx / 4;
      const o: KeyframeAnimationOptions = { fill: 'forwards' }, was = view(), { tab } = useUi.getState();
      const a = move(was, [{ transform: shift(from) }, { transform: shift(to) }], 220, o);
      const b = page && move(page, [{ transform: shift(from + by) }, { transform: shift(to + by) }], 220, o);
      const finish = () => {
        if (swipe !== s) return;
        swipe = null; was.style.transform = '';
        page?.removeAttribute('style'); b?.cancel(); // this page stays and becomes the open one
        const now = useUi.getState(), tapped = now.tab !== tab || (now.heading && now.heading !== next); // another tab, while the page was sliding
        if (go && !tapped) openTab(next);
        show(null); a?.cancel();
      };
      if (a) a.onfinish = finish; else finish();
    };
    addEventListener('pointerup', end, { signal });
    addEventListener('pointercancel', end, { signal });
    // Lifting the finger after a swipe must not press what is under it.
    addEventListener('click', ev => { if (swiped) { swiped = false; ev.stopPropagation(); ev.preventDefault(); } }, { signal, capture: true });
    return () => { stop.abort(); swipe = null; };
  }, []);
  return beside;
}
