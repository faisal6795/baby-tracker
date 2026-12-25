// One drawing for each of the kind words in lib/cheer.ts. The class names move them (globals.css).
import type { ReactNode } from 'react';
import type { CheerId } from '../../lib/cheer.ts';

const INK = '#12303f', PINK = '#ff9dbf', ROSE = '#e0608f';
const Line = ({ d }: { d: string }) => <path d={d} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />;
const Face = ({ x, y, s = 1, asleep }: { x: number; y: number; s?: number; asleep?: boolean }) =>
  <g transform={`translate(${x} ${y}) scale(${s})`}><circle cx="-20" cy="7" r="5" fill={PINK} /><circle cx="20" cy="7" r="5" fill={PINK} />
    {asleep ? <Line d="M-16-1q5 5 10 0M6-1q5 5 10 0" /> : <g className="blink"><circle cx="-11" r="3.2" fill={INK} /><circle cx="11" r="3.2" fill={INK} /></g>}<Line d="M-6 7q6 6 12 0" /></g>;
const Heart = ({ x, y, s, move = '' }: { x: number; y: number; s: number; move?: string }) =>
  <g transform={`translate(${x} ${y}) scale(${s})`}><path className={move} fill={ROSE} d="M0 18C-26 2-22-18-9-18-4-18-1-15 0-11 1-15 4-18 9-18 22-18 26 2 0 18Z" /></g>;
const Back = ({ color }: { color: string }) => <circle cx="100" cy="85" r="78" fill={color} />;
const Star = ({ x, y, when }: { x: number; y: number; when?: string }) => <path className={`twinkle ${when ?? ''}`} fill="#f4eccd" d={`M${x} ${y - 7}l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z`} />;
const Steam = ({ x, when }: { x: number; when?: string }) => <path className={`steam ${when ?? ''}`} d={`M${x} 52q-7-8 0-16t0-16`} fill="none" stroke="#808ce0" strokeWidth="5" strokeLinecap="round" />;
const around = (n: number, draw: (degrees: number) => ReactNode) => Array.from({ length: n }, (_, i) => draw(i * 360 / n));

const ART: Record<CheerId, ReactNode> = {
  heart: <><Back color="#fbe4ec" /><Heart x={38} y={62} s={.5} move="rise" /><Heart x={160} y={50} s={.4} move="rise late" /><Heart x={150} y={122} s={.35} move="rise later" />
    <g className="beat"><Heart x={100} y={86} s={2.7} /><Face x={100} y={74} s={1.1} /></g></>,
  moon: <><Back color="#252e63" /><Star x={42} y={52} /><Star x={158} y={60} when="late" /><Star x={148} y={128} when="later" /><Star x={54} y={126} when="late" />
    <g className="bob"><circle cx="100" cy="92" r="42" fill="#f4eccd" /><circle cx="74" cy="112" r="5" fill="#e3d8ae" /><circle cx="122" cy="118" r="7" fill="#e3d8ae" />
      <path fill="#aab5f5" d="M62 74C70 40 112 22 146 52c-12-2-18 2-14 14-24-10-46-6-70 8Z" /><circle cx="148" cy="56" r="8" fill="#fff" /><Face x={100} y={92} s={1.1} asleep /></g></>,
  sun: <><Back color="#bfe3f2" /><g className="turn">{around(12, a => <path key={a} d="M100 32v-13" transform={`rotate(${a} 100 85)`} stroke="#f2a900" strokeWidth="8" strokeLinecap="round" />)}</g>
    <g className="bob"><circle cx="100" cy="85" r="42" fill="#ffcb4d" /><Face x={100} y={83} s={1.2} /></g></>,
  milk: <><Back color="#dfeef8" /><g className="bob"><path className="wave" fill={ROSE} d="M74 84C52 100 44 122 40 146c22-6 44-6 60 0 16-6 38-6 60 0-4-24-12-46-34-62Z" />
    <path fill="#fff" stroke="#c5dcec" strokeWidth="2" d="M100 26C94 44 62 74 62 102a38 38 0 0 0 76 0C138 74 106 44 100 26Z" /><Face x={100} y={98} s={1.1} /><Heart x={100} y={124} s={.38} /></g></>,
  bears: <><Back color="#fdedcf" /><Heart x={142} y={48} s={.5} move="rise" /><Heart x={158} y={72} s={.35} move="rise late" />
    <g className="lean"><circle cx="52" cy="54" r="14" fill="#b98258" /><circle cx="112" cy="54" r="14" fill="#b98258" /><circle cx="52" cy="54" r="7" fill="#e9c4a0" /><circle cx="112" cy="54" r="7" fill="#e9c4a0" />
      <circle cx="82" cy="88" r="42" fill="#b98258" /><ellipse cx="82" cy="102" rx="17" ry="13" fill="#e9c4a0" /><ellipse cx="82" cy="95" rx="5" ry="3.5" fill={INK} /><Face x={82} y={92} s={1.2} asleep /></g>
    <g className="nestle"><circle cx="117" cy="92" r="9" fill="#d3a077" /><circle cx="153" cy="92" r="9" fill="#d3a077" /><circle cx="135" cy="114" r="27" fill="#d3a077" />
      <ellipse cx="135" cy="122" rx="11" ry="8" fill="#f6dfc6" /><ellipse cx="135" cy="118" rx="3.5" ry="2.5" fill={INK} /><Face x={135} y={115} s={.8} asleep /></g></>,
  flower: <><Back color="#dcf1ea" /><g className="sway"><path d="M100 130V84" stroke="#12876a" strokeWidth="6" strokeLinecap="round" />
    <path fill="#2fa283" d="M100 118c10-14 24-12 28-10-4 10-16 16-28 10ZM100 124c-10-14-24-12-28-10 4 10 16 16 28 10Z" />
    <g className="open">{around(8, a => <ellipse key={a} cx="100" cy="34" rx="12" ry="18" transform={`rotate(${a} 100 64)`} fill={PINK} />)}<circle cx="100" cy="64" r="24" fill="#ffcb4d" /><Face x={100} y={62} s={.8} /></g></g>
    <path fill="#c98a5b" d="M74 128h52l-6 30H80Z" /><rect x="69" y="122" width="62" height="11" rx="4" fill="#b57748" /></>,
  cup: <><Back color="#e4e7fb" /><Steam x={82} /><Steam x={100} when="late" /><Steam x={118} when="later" />
    <g className="bob"><path d="M136 78h10a15 15 0 0 1 0 30h-12" fill="none" stroke="#fff" strokeWidth="9" /><path fill="#fff" d="M60 62h80v34a34 34 0 0 1-34 34H94a34 34 0 0 1-34-34Z" /><ellipse cx="100" cy="63" rx="40" ry="7" fill="#c98a5b" /><Face x={100} y={94} s={1.1} /></g>
    <ellipse cx="100" cy="137" rx="50" ry="6" fill="#fff" /></>,
};
export const CheerArt = ({ id }: { id: CheerId }) => <svg viewBox="0 0 200 170" aria-hidden="true">{ART[id]}</svg>;
