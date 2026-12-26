import { useEffect, useLayoutEffect, useRef } from 'react';
import { closeSheet, useUi } from '../../store/ui.ts';
import { SheetBody } from '../sheets/SheetBody.tsx';

const beside = (sheet: Element, p: { clientX: number; clientY: number }) => { const r = sheet.getBoundingClientRect(); return p.clientY < r.top || p.clientX < r.left || p.clientX > r.right; };

// The panel that comes up from below. What is in it is drawn by SheetBody.
export function SheetFrame() {
  const sheet = useUi(s => s.sheet), open = useUi(s => s.sheetOpen), id = useUi(s => s.sheetId), box = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const d = box.current!;
    if (!open) {
      if (!d.open) return;
      d.close(); // the browser gives the focus back to what opened it, and the page can be used at once
      d.classList.add('leaving');
      const gone = () => d.classList.remove('leaving');
      Promise.allSettled(d.getAnimations().map(a => a.finished)).then(gone);
      return gone;
    }
    if (!d.open) d.showModal();
    d.firstElementChild!.scrollTop = 0;
  }, [open, sheet]);

  // Behind an open sheet the page stays still. In some browsers the CSS alone does not stop it, and React's touch listeners can't.
  useEffect(() => {
    const still = (ev: TouchEvent) => {
      const d = box.current!;
      if (!ev.cancelable || ev.touches.length > 1 || !d.open) return;
      const inner = d.firstElementChild!, on = ev.target as Element;
      const typing = on === document.activeElement && on.matches('input, textarea'); // moving the cursor
      const scrolls = !beside(d, ev.touches[0]) && inner.scrollHeight > inner.clientHeight;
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
    onCancel={ev => { ev.preventDefault(); leave(); }} // the browser would close it without the slide
    onClose={() => { if (!box.current!.open) closeSheet(); }} // comes late: the next sheet may be open already
    onClick={ev => { if (ev.target === ev.currentTarget && beside(ev.currentTarget, ev)) leave(); }}>
    <div><div>{sheet && <SheetBody key={id} sheet={sheet} />}</div></div>
  </dialog>;
}
