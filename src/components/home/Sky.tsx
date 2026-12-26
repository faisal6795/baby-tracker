import { useLayoutEffect, useRef, useState } from 'react';
import { running } from '../../lib/entries.ts';
import { clock, plural, shortDate } from '../../lib/format.ts';
import { dayStart, daysBetween, dur, HOUR, lastDay, lastWake } from '../../lib/stats.ts';
import { sleep, wake } from '../../store/actions.ts';
import { useLog } from '../../store/log.ts';
import { openSheet, redraw, useNow, useUi } from '../../store/ui.ts';
import { GlassButton } from '../ui/GlassButton.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Live } from '../ui/Live.tsx';
import { Segmented } from '../ui/Segmented.tsx';
import { Petals } from './Petals.tsx';

let wasAsleep: boolean | null = null; // kept while another page is open: a change made there still shows on coming back

export function Sky() {
  const { entries, settings } = useLog(s => s.data), draws = useUi(s => s.draws), now = useNow();
  const nap = running(entries, 'sleep'), asleep = !!nap, since = nap ? nap.start : lastWake(entries);
  const age = daysBetween(settings.dob, dayStart(now)), weeks = Math.floor(age / 7), days = age % 7, day = lastDay(entries, now);

  // True while the switch fades to its new colours. It has to be there in the same drawing as those colours, and gone before the next change.
  const [sky, setSky] = useState(wasAsleep ?? asleep), [changed, setChanged] = useState(false), header = useRef<HTMLElement>(null);
  if (sky !== asleep) { setSky(asleep); setChanged(true); }
  useLayoutEffect(() => {
    localStorage.setItem('sky', asleep ? 'asleep' : 'awake'); // so the next loading screen has the right sky
    // The petals grow again, but not while this page only shows beside another one during a swipe.
    if (wasAsleep !== null && wasAsleep !== asleep && useUi.getState().tab === 'home') redraw();
    wasAsleep = asleep;
  }, [asleep]);
  // Some browsers would mix the buttons' own colour fade into this one.
  useLayoutEffect(() => { header.current!.querySelectorAll<HTMLElement>('.pair button, .me').forEach(b => { b.style.transition = changed ? 'none' : ''; }); }, [changed]);

  return <header ref={header} className={`sky${asleep ? ' asleep' : ''}${changed ? ' changed' : ''}`} onAnimationEnd={ev => { if (ev.animationName === 'settle') setChanged(false); }}>
    <div className="top"><div className="baby"><h1>{settings.name}</h1>
      <p>{!!weeks && <><b>{weeks}</b>{` week${weeks === 1 ? '' : 's'} ${days ? '' : 'old'}`}</>}{(!!days || !weeks) && <><b>{days}</b>{` day${days === 1 ? '' : 's'} old`}</>}</p></div>
      <GlassButton className="me" aria-label="Settings" onClick={() => openSheet({ is: 'settings' })}><Icon name="settings" /></GlassButton></div>
    <div className="clock"><Petals key={draws} day={day} now={now} />
      <div className="mid">{!since ? <b>No sleep<br />logged yet</b>
        : !asleep && now - since > 12 * HOUR ? <><b>No sleep</b><b>logged since</b><span>{shortDate(since)}</span><span>{clock(since)}</span></> // that long awake means a missed entry
        : <><b>{asleep ? 'Asleep' : 'Awake'}</b><strong className={now - since >= 10 * HOUR ? 'long' : undefined}><Live text={() => dur(Date.now() - since)} /></strong><span>{`since ${clock(since)}`}</span></>}</div></div>
    <p className="sum"><b>{`${dur(day.sleep)} of sleep `}<span className="fed">{plural(day.feeds.length, 'feed')}</span></b><br />in the last 24 hours</p>
    <Segmented className="pair" aria-label="Sleep or awake" value={asleep ? 'sleep' : 'wake'} onPick={v => (v === 'sleep' ? sleep() : wake())} choices={[
      { value: 'sleep', label: <><Icon name="sleep" />{asleep ? 'Asleep' : 'Sleep'}</> },
      { value: 'wake', label: <><Icon name="vitd" />{asleep ? 'Wake up' : 'Awake'}</> }]} />
  </header>;
}
