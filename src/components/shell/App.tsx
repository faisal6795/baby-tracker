'use client';
import { useEffect } from 'react';
import { dayStart, MIN } from '../../lib/stats.ts';
import { connect, onFailure, useLog } from '../../store/log.ts';
import { closeSheet, toast, useUi } from '../../store/ui.ts';
import { lookAgain } from '../glass/lookAgain.ts';
import { loadGlass } from '../glass/useGlass.ts';
import { Pages } from './Pages.tsx';
import { PullToRefresh } from './PullToRefresh.tsx';
import { Reveal } from './Reveal.tsx';
import { SheetFrame } from './SheetFrame.tsx';
import { Tabs } from './Tabs.tsx';
import { Toast } from './Toast.tsx';
import { TopStrip } from './TopStrip.tsx';

onFailure(() => toast('That was not saved. Check that you are logged in, then try again.'));

export function App() {
  const gate = useLog(s => s.gate);

  useEffect(() => {
    connect(); loadGlass();
    // Opens without the internet. Not on localhost, where it would hide new code; 127.0.0.1 behaves like a phone.
    if (location.hostname !== 'localhost') navigator.serviceWorker?.register('/sw.js').catch(console.error);

    const stop = new AbortController(), { signal } = stop;
    let day = dayStart(Date.now());
    const again = () => { day = dayStart(Date.now()); useUi.setState(s => ({ tick: s.tick + 1 })); };
    // "20 min ago" labels and the ring move on their own; also after unlocking the phone.
    const minute = setInterval(() => { if (!document.hidden && (useUi.getState().tab === 'home' || day !== dayStart(Date.now()))) again(); }, MIN);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) again(); }, { signal });
    phoneDark.addEventListener('change', lookAgain, { signal });
    // Some browsers show :active styles only when the page listens for touches.
    document.addEventListener('touchstart', () => {}, { signal, passive: true });
    return () => { stop.abort(); clearInterval(minute); };
  }, []);

  useEffect(() => { if (gate) closeSheet(); }, [gate]);

  return <><Pages /><Tabs /><SheetFrame /><Toast /><PullToRefresh /><Reveal /><TopStrip /></>;
}
