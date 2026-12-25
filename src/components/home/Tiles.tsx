import { latest, running } from '../../lib/entries.ts';
import { ago, clock, feedClock, mins, SIDE } from '../../lib/format.ts';
import { dayStart, nextSide } from '../../lib/stats.ts';
import type { Entry } from '../../lib/types.ts';
import { add, openFeed, vitamin } from '../../store/actions.ts';
import { useLog } from '../../store/log.ts';
import { openSheet, useNow } from '../../store/ui.ts';
import { GlassButton } from '../ui/GlassButton.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Live } from '../ui/Live.tsx';

const lastFeed = (e: Entry) => ago(e.start) + (e.mode === 'bottle' ? `, ${e.ml} ml` : e.mode ? `, ${mins((e.left ?? 0) + (e.right ?? 0))}` : '');

export function Tiles() {
  const { entries } = useLog(s => s.data), today = dayStart(useNow());
  const feeding = running(entries, 'feed'), fed = latest(entries, 'feed', e => e.end), next = nextSide(entries);
  const diaper = latest(entries, 'diaper'), pump = latest(entries, 'pump'), given = latest(entries, 'vitd', e => e.start >= today);
  return <div className="acts">
    <GlassButton className="act wide feed" onClick={() => openFeed()}><Icon name="feed" /><span><b>{feeding ? 'Feeding now' : 'Feed'}</b><span>{feeding ? <span><Live text={() => feedClock(feeding).total} /></span> : fed ? lastFeed(fed) : 'None yet'}</span></span>
      {!feeding && next && <span className="next-side">Next side<strong>{SIDE[next]}</strong></span>}</GlassButton>
    <GlassButton className="act diaper" onClick={() => openSheet({ is: 'diaper' })}><Icon name="diaper" /><span><b>Diaper</b><span>{diaper ? ago(diaper.start) : 'None yet'}</span></span></GlassButton>
    <GlassButton className={`act vitd${given ? ' given' : ''}`} onClick={vitamin}><Icon name="vitd" /><span><b>Vitamin D</b><span>{given ? `Given ${clock(given.start)}` : 'Not given yet today'}</span></span></GlassButton>
    <GlassButton className="act pump" onClick={() => add('pump')}><Icon name="pump" /><span><b>Pump</b><span>{pump ? `${ago(pump.start)}, ${pump.ml} ml` : 'None yet'}</span></span></GlassButton>
    <GlassButton className="act plain" onClick={() => openSheet({ is: 'more' })}><Icon name="more" /><span><b>More</b><span>Medicine, bath</span></span></GlassButton>
  </div>;
}
