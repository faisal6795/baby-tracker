import type { ButtonHTMLAttributes } from 'react';
import { useGlass } from '../glass/useGlass.ts';

// A button on a page (not in a sheet) that gets the liquid glass once it has loaded.
export function GlassButton({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { layer } = useGlass();
  return <button type="button" data-glass-host={layer ? '' : undefined} {...props}>{layer}{children}</button>;
}
