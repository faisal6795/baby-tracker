import { useEffect, useRef } from 'react';
import { refresh, useLog } from '../../store/log.ts';
import { toast, useUi } from '../../store/ui.ts';
import { cheerOpen, soon } from './Cheer.tsx';
import { swiping } from './useSwipe.ts';

const FAR = 70;

// A newer version of the app, if one was published: true once it is ready to open.
async function newVersion() {
  const update = async () => {
    const app = await navigator.serviceWorker?.getRegistration();
    const ready = new Promise<boolean>(r => navigator.serviceWorker?.addEventListener('controllerchange', () => r(true), { once: true }));
    await app?.update();
    return app?.installing || app?.waiting ? ready : false;
  };
  return Promise.race([update().catch(() => false), new Promise<boolean>(r => setTimeout(r, 8000, false))]); // false without a connection
}

export function PullToRefresh() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const stop = new AbortController(), { signal } = stop;
    let pull: { x: number; y: number; on?: boolean } | null = null, busy = false;
    const drop = (by: number, cls = '') => {
      const { style } = box.current!;
      box.current!.className = cls; style.setProperty('--by', `${by}px`); style.setProperty('--full', `${Math.min(1, by / FAR)}`);
    };
    async function start() {
      pull = null; busy = true; drop(FAR, 'busy');
      const [ok, renewed] = await Promise.all([refresh(), newVersion(), new Promise(r => setTimeout(r, 700))]), typing = () => useUi.getState().sheetOpen;
      if (renewed && !typing() && !cheerOpen()) return location.reload(); // otherwise it opens next time, and nothing being typed is lost
      busy = false; drop(0); useUi.setState(s => ({ tick: s.tick + 1 }));
      if (!typing()) toast(ok ? 'Up to date' : 'No connection. This is what is saved on this phone.', [], ok ? 2000 : 7000);
      soon('refresh', 600);
    }
    const letGo = () => { if (pull) { pull = null; drop(0); } };
    const onPage = (ev: TouchEvent) => (ev.target as Element).closest('#view');
    // React's own touch listeners can't stop the page from scrolling, so these are the browser's.
    document.addEventListener('touchstart', ev => {
      if (!onPage(ev)) return; // a second finger on the bar or a message is not part of the pull
      const [f] = ev.touches;
      if (pull) drop(0); // a second finger ends it
      pull = !busy && !useLog.getState().gate && scrollY <= 0 && ev.touches.length === 1 ? { x: f.clientX, y: f.clientY } : null;
      // Not on the document: if what is under the finger leaves the page meanwhile, only that element still hears it lift.
      if (pull) for (const type of ['touchend', 'touchcancel']) ev.target!.addEventListener(type, letGo, { once: true, signal });
    }, { signal, passive: true });
    document.addEventListener('touchmove', ev => {
      if (!pull) return;
      const dx = ev.touches[0].clientX - pull.x, dy = ev.touches[0].clientY - pull.y;
      if (swiping() || (!pull.on && dy <= Math.abs(dx))) { pull = null; drop(0); return; }
      pull.on = true;
      if (ev.cancelable) ev.preventDefault(); // or the iPhone starts its own bounce
      const by = Math.max(0, Math.min(FAR, dy / 2));
      drop(by, 'held');
      if (by === FAR) start(); // the circle is full
    }, { signal, passive: false });
    return () => stop.abort();
  }, []);
  return <div id="pull" aria-hidden="true" ref={box}><svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="22" /><circle className="arc" cx="28" cy="28" r="22" pathLength="1" /></svg><svg className="face" viewBox="8 14 84 78"><g fill="#f6d3b5"><circle cx="19" cy="54" r="7.500" /><circle cx="81" cy="54" r="7.500" /></g><circle cx="50" cy="53" r="32" fill="#fbe3cb" /><g fill="#ff9dbf"><circle cx="31.500" cy="64" r="4.800" /><circle cx="68.500" cy="64" r="4.800" /></g><path fill="none" stroke="#12303f" strokeWidth="4.500" strokeLinecap="round" d="M50 22c-7 1-8 11 0 11 6 0 6-8 1-8M44.500 67q5.500 4.500 11 0M30.500 53q6.500 6.500 13 0M56.500 53q6.500 6.500 13 0" /></svg></div>;
}
