// Kind words, on every 3rd opening and every 3rd refresh.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { create } from 'zustand';
import { isTime, pick, type Moment, type Words } from '../../lib/cheer.ts';
import { lastDay } from '../../lib/stats.ts';
import { cheerNow, useLog } from '../../store/log.ts';
import { useUi } from '../../store/ui.ts';
import { CheerCard } from './CheerCard.tsx';

type Kind = 'open' | 'refresh'; // each with its own count
const useCard = create<{ card: { words: Words; moment: Moment } | null }>()(() => ({ card: null }));
const count = (): { open?: number; refresh?: number; id?: string } => JSON.parse(localStorage.getItem('cheer') ?? '{}');
export const cheerOpen = () => !!document.querySelector('#cheer[open]');

// Someone who is already tapping came to log something, so the words wait for the next opening or refresh.
let touched = false;
export function soon(kind: Kind, ms: number) {
  if (useLog.getState().gate) return;
  const seen = count(), times = (seen[kind] ?? 0) + 1;
  localStorage.setItem('cheer', JSON.stringify({ ...seen, [kind]: times }));
  touched = false;
  if (cheerNow || isTime(times)) setTimeout(show, ms, kind);
}
function show(kind: Kind) {
  const { data, gate } = useLog.getState();
  if (touched || gate || useUi.getState().sheetOpen || cheerOpen() || document.hidden) return;
  const now = Date.now(), hour = new Date(now).getHours(), seen = count();
  const moment = { name: data.settings.name, night: hour >= 22 || hour < 5, feeds: lastDay(data.entries, now).feeds.length };
  const words = pick(moment, seen.id, Math.random());
  localStorage.setItem('cheer', JSON.stringify({ ...seen, [kind]: 0, id: words.id }));
  useCard.setState({ card: { words, moment } });
}

export function Cheer() {
  const { card } = useCard(), box = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { if (card && !box.current!.open) box.current!.showModal(); }, [card]);
  useEffect(() => {
    const tap = () => { touched = true; };
    addEventListener('pointerdown', tap, true);
    return () => removeEventListener('pointerdown', tap, true);
  }, []);
  // A tap anywhere, on it or beside it, closes it.
  return <dialog id="cheer" aria-labelledby="cheer-title" ref={box} onClick={() => box.current!.close()}><div>{card && <CheerCard {...card} />}</div></dialog>;
}
