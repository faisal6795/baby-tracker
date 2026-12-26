// Liquid glass, as the first child of an element with `data-glass-host`. Until the kit has loaded, or without WebGL, the CSS shows the same shapes and colours, plain.
import { create } from 'zustand';

type Kit = typeof import('./Layer.tsx');
const useKit = create<{ kit: Kit | null }>()(() => ({ kit: null }));
export const loadGlass = () => import('./Layer.tsx').then(kit => useKit.setState({ kit })).catch(console.error);

export const Glass = ({ is }: { is: 'button' | 'bar' | 'message' }) => useKit(s => s.kit)?.[is] ?? null;
// The drop that slides to the chosen one, and can be dragged there. It finds the choices by their role, and the chosen one by the Pill in it.
export function Lens({ value, over }: { value: string; over?: 'glass' }) {
  const kit = useKit(s => s.kit);
  return kit && <kit.Lens value={value} orientation="horizontal" surface={over ? 'hybrid' : 'liquid'} />;
}
export const Pill = () => <i className="pill" data-glass-highlight="" aria-hidden="true" />;
