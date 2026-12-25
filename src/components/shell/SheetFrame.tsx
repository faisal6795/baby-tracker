import { useEffect, useLayoutEffect, useRef } from 'react';
import { closeSheet, useUi } from '../../store/ui.ts';
import { SheetBody } from '../sheets/SheetBody.tsx';

const beside = (sheet: Element, p: { clientX: number; clientY: number }) => { const r = sheet.getBoundingClientRect(); return p.clientY < r.top || p.clientX < r.left || p.clientX > r.right; };

// The panel that comes up from below. What is in it is drawn by SheetBody.
export function SheetFrame() {
  const sheet = useUi(s => s.sheet), open = useUi(s => s.sheetOpen), id = useUi(s => s.sheetId), box = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const d = box.current!;
    if (!open) return d.close(); // the browser gives the focus back to what opened it
    if (!d.open) d.showModal();
    d.firstElementChild!.scrollTop = 0;
  }, [open, sheet]);

  // Behind an open sheet or popup the page stays still. On an iPhone the CSS alone does not stop it, and React's touch listeners can't.
  useEffect(() => {
    const still = (ev: TouchEvent) => {
      if (!ev.cancelable || ev.touches.length > 1 || !document.querySelector('dialog[open]')) return;
      const d = box.current!, inner = d.firstElementChild!, on = ev.target as Element;
      const typing = on === document.activeElement && on.matches('input, textarea'); // moving the cursor
      const scrolls = d.open && !beside(d, ev.touches[0]) && inner.scrollHeight > inner.clientHeight;
      if (!typing && !scrolls) ev.preventDefault();
    };
    document.addEventListener('touchmove', still, { passive: false });
    return () => document.removeEventListener('touchmove', still);
  }, []);

  // Leaving by accident (tap outside, Escape) never throws away typed text.
  function leave() {
    if (!useUi.getState().dirty) return closeSheet();
    const error = box.current!.querySelector('.error');
    if (!error) return;
    error.textContent = 'Not saved yet. Tap Save to keep this, or Close to discard it.';
    error.scrollIntoView({ block: 'nearest' });
  }

  return <dialog id="sheet" aria-labelledby="sheet-title" ref={box}
    onInput={() => useUi.setState({ dirty: true })}
    onCancel={ev => { if (useUi.getState().dirty) { ev.preventDefault(); leave(); } }}
    onClose={() => { if (!box.current!.open) closeSheet(); }} // comes late: the next sheet may be open already
    onClick={ev => { if (ev.target === ev.currentTarget && beside(ev.currentTarget, ev)) leave(); }}>
    <div>{sheet && <SheetBody key={id} sheet={sheet} />}</div>
  </dialog>;
}
