import { useLayoutEffect } from 'react';
import { move } from '../../lib/motion.ts';
import { useLog } from '../../store/log.ts';
import { view } from '../../store/navigate.ts';

// The loading clock glides to where Home has its own, while the sky rolls up to its place. Taps already reach the page.
function reveal(loading: boolean) {
  const load = document.getElementById('load')!;
  if (loading) { load.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); }); load.inert = false; load.hidden = false; return; }
  if (load.hidden || load.inert) return;
  load.inert = true;
  const sky = view().querySelector('.sky'), done = () => { load.hidden = true; load.inert = false; };
  if (!sky) { const out = move(load, { opacity: [1, 0] }, 300); if (out) out.onfinish = done; else done(); return; }
  load.classList.toggle('asleep', sky.classList.contains('asleep'));
  const flower = load.querySelector('.flower')!, from = flower.getBoundingClientRect(), to = sky.querySelector('.clock')!.getBoundingClientRect(), keep: KeyframeAnimationOptions = { fill: 'forwards' };
  move(flower, { transform: ['none', `translate(${to.left - from.left}px, ${to.top - from.top}px)`] }, 620, keep);
  for (const n of load.querySelectorAll('.sleeper, p, small, :scope > svg')) move(n, { opacity: 0 }, 260, keep);
  move(load, { clipPath: ['inset(0 0 0 0)', `inset(0 0 ${innerHeight - sky.getBoundingClientRect().bottom}px 0)`] }, 620, keep);
  const out = move(load, { opacity: [1, 0] }, 260, { ...keep, delay: 480 });
  if (out) out.onfinish = done; else done();
}

export function Reveal() {
  const gate = useLog(s => s.gate);
  useLayoutEffect(() => reveal(gate === 'loading'), [gate]);
  return null;
}
