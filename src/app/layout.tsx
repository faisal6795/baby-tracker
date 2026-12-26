import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Baby Tracker',
  robots: 'noindex',
  icons: { apple: '/icon-180.png' },
  appleWebApp: { title: 'Baby Tracker', statusBarStyle: 'black-translucent' },
  other: { 'apple-mobile-web-app-capable': 'yes' }, // Next writes only the newer name, which older browsers don't know
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

// Runs before anything is drawn, so a dark screen never flashes white. Settings and Glass use both names too.
const THEME = `const phoneDark = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const t = localStorage.getItem('theme');
  document.documentElement.dataset.theme = t === 'dark' || (t !== 'light' && phoneDark.matches) ? 'dark' : 'light';
}
applyTheme();
phoneDark.addEventListener('change', applyTheme);`;

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
    <body>{children}</body>
  </html>;
}
