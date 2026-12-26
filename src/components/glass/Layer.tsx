// The glass itself, from the kit. Loaded after the first drawing: see Glass.tsx.
import { GLASS_CSS, GlassLayer } from './kit/glass-layer.tsx';

// React would put the kit's <style> after globals.css. It finds this one by its name and uses it, so ours still wins.
const style = Object.assign(document.createElement('style'), { textContent: GLASS_CSS });
Object.assign(style.dataset, { href: 'liquid-glass', precedence: 'default' });
document.head.prepend(style);

// A finger on a switch or the tab bar that never reports lifting would hold the drop for good. The next touch ends it.
let down: number | null = null;
addEventListener('pointerdown', ev => {
  if (!ev.isPrimary) return;
  if (down !== null && down !== ev.pointerId) dispatchEvent(new PointerEvent('pointercancel', { pointerId: down }));
  down = (ev.target as Element).closest('[role=radiogroup], [role=tablist]') ? ev.pointerId : null;
}, true);
for (const end of ['pointerup', 'pointercancel'] as const) addEventListener(end, ev => { if (ev.pointerId === down) down = null; }, true);

export { GlassLens as Lens } from './kit/glass-lens.tsx';
// In the button's own colour. The kit's inner shading and top reflection are off: they would grey the app's colours.
export const button = <GlassLayer material="tinted" optics={{ inner: 0, reflection: 0, fresnel: .35, caustic: 0 }} />;
// Clear glass that bends what is behind it, tinted with --glass-tint.
export const bar = <GlassLayer tint={.8} blur={5} swell={false} slack={{ x: 40, y: 40, fixedWidth: true }} optics={{ pointerLight: false }} />;
export const message = <GlassLayer tint={.86} blur={6} swell={false} slack={{ fixedWidth: true }} optics={{ pointerLight: false }} />;
