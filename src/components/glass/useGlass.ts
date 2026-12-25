// For buttons that stay in place. What slides or opens (bar, sheets, popup, messages, switches) is glass in the CSS, there from its first frame.
// Until the kit has loaded, or without WebGL, the CSS shows the same shapes and colours, plain.
import type { ReactNode } from 'react';
import { create } from 'zustand';

export const useGlass = create<{ layer: ReactNode }>()(() => ({ layer: null }));
export const loadGlass = () => import('./Layer.tsx').then(({ layer }) => useGlass.setState({ layer })).catch(console.error);
