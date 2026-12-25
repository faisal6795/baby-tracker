import { useEffect, useLayoutEffect } from 'react';
import { useLog } from '../../store/log.ts';
import { view } from '../../store/navigate.ts';
import { useNow, useUi } from '../../store/ui.ts';

// The solid strip behind the phone's clock (in page.tsx) takes the colour of what is under it.
function edge() {
  const strip = document.getElementById('top')!, sky = view().querySelector('.sky');
  strip.className = sky && sky.getBoundingClientRect().bottom > strip.offsetHeight ? `on ${sky.classList.contains('asleep') ? 'asleep' : ''}` : '';
}
// Some iPhones (iOS 26.1, 27) tell a Home Screen app that their clock takes no room, though the page lies under it. Then room is made here.
function clockRoom() {
  if ((navigator as { standalone?: boolean }).standalone && innerHeight >= screen.height && innerHeight > innerWidth && document.getElementById('top')!.offsetHeight <= 12) document.documentElement.style.setProperty('--clock', '62px');
}

export function TopStrip() {
  const { gate } = useLog(); useUi(s => s.tab); useNow(); // whatever can change the sky
  useLayoutEffect(() => { if (!gate) edge(); });
  useLayoutEffect(() => {
    clockRoom();
    addEventListener('scroll', edge, { passive: true }); addEventListener('resize', clockRoom);
    return () => { removeEventListener('scroll', edge); removeEventListener('resize', clockRoom); };
  }, []);
  return null;
}
