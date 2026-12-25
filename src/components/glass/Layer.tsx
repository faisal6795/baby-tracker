// The glass itself, from the kit. Loaded after the first drawing: see useGlass.ts.
import { GLASS_CSS, GlassLayer } from './kit/glass-layer.tsx';

// React would put the kit's <style> after globals.css. It finds this one by its name and uses it, so ours still wins.
const style = Object.assign(document.createElement('style'), { textContent: GLASS_CSS });
Object.assign(style.dataset, { href: 'liquid-glass', precedence: 'default' });
document.head.prepend(style);

// The kit's shading would grey the app's colours.
export const layer = <GlassLayer material="tinted" swell={false} flash={0} optics={{ inner: 0, reflection: 0, fresnel: 0, caustic: 0 }} />;
