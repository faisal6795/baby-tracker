import type { ButtonHTMLAttributes } from 'react';
import { Glass } from '../glass/Glass.tsx';

// A button of liquid glass, in the colour its CSS gives it.
export const GlassButton = ({ children, type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) =>
  <button type={type} data-glass-host="" {...props}><Glass is="button" />{children}</button>;
