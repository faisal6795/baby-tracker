// The line icons. `f` fills when its button is chosen, `c` is then cut out of it (globals.css).
import type { ReactNode } from 'react';

const ICONS = {
  feed: <><path d="M9 2h6M10 2v3M14 2v3M8 8a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3ZM8 12h3M8 16h3"/></>,
  diaper: <><path d="M3 6h18v3c0 6-4 10-9 10S3 15 3 9ZM3 10c4 0 6 3 6 8M21 10c-4 0-6 3-6 8"/></>,
  vitd: <><circle cx="12" cy="12" r="5"/><path d="M12 1.5v2M12 20.500v2M1.500 12h2M20.500 12h2M4.600 4.600 6 6M18 18l1.400 1.400M4.600 19.400 6 18M18 6l1.400-1.400"/></>,
  pump: <><path d="M12 3s6.500 7 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10 12 3 12 3Z"/><path d="M9 15a3 3 0 0 0 3 3"/></>,
  more: <><path d="M12 5v14M5 12h14"/></>,
  home: <><path className="f" d="M4 11 12 4l8 7v8a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19Z"/><path className="c" d="M9.500 20v-5.500h5V20"/></>,
  history: <><circle className="f" cx="12" cy="12" r="8.500"/><path className="c" d="M12 7.500V12l3 2"/></>,
  charts: <><rect className="f" x="3.500" y="12" width="4" height="8" rx="1.200"/><rect className="f" x="10" y="4" width="4" height="16" rx="1.200"/><rect className="f" x="16.500" y="8.500" width="4" height="11.500" rx="1.200"/></>,
  health: <><path className="f" d="M12 20S3.500 15 3.500 8.800A4.600 4.600 0 0 1 12 6.500a4.600 4.600 0 0 1 8.500 2.300C20.500 15 12 20 12 20Z"/></>,
  med: <><rect x="2.500" y="8" width="19" height="8" rx="4"/><path d="M12 8v8"/></>,
  tummy: <><path d="M3 18h18M6 14c3 0 3-5 7-5h5"/><circle cx="19" cy="6" r="2.500"/></>,
  bath: <><path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5ZM6 12V6a2 2 0 0 1 4 0"/></>,
  growth: <><path d="M4 20V4M4 20h16M7 16l4-5 3 2 5-7"/></>,
  note: <><path d="M5 4h14v11l-5 5H5ZM14 20v-5h5M8.500 8.500h7M8.500 12h4"/></>,
  sleep: <><path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z"/></>,
  all: <><path d="M4 7h16M4 12h16M4 17h10"/></>,
  dots: <><path d="M6 12h.01M12 12h.01M18 12h.01" strokeWidth="3.500"/></>,
  check: <><path d="m6 12.500 4 4 8-9"/></>,
  settings: <><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></>,
} satisfies Record<string, ReactNode>;
export type IconName = keyof typeof ICONS;

export function Icon({ name }: { name: IconName }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>;
}
