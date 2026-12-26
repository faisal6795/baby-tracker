import { useReducer } from 'react';
import { running } from '../../lib/entries.ts';
import { feedClock, SIDE } from '../../lib/format.ts';
import { nextSide } from '../../lib/stats.ts';
import type { Side } from '../../lib/types.ts';
import { endFeed, openFeed, side } from '../../store/actions.ts';
import { useLog } from '../../store/log.ts';
import type { FeedMode, Sheet } from '../../store/ui.ts';
import { Live } from '../ui/Live.tsx';
import { Segmented, type Choice } from '../ui/Segmented.tsx';
import { EntryForm } from './EntrySheet.tsx';
import { SheetHead } from './SheetHead.tsx';
import { GlassButton } from '../ui/GlassButton.tsx';

const MODES: Choice<FeedMode>[] = [{ value: 'timer', label: 'Timer' }, { value: 'past', label: 'Past feed' }, { value: 'bottle', label: 'Bottle' }];

export function FeedSheet({ sheet }: { sheet: Extract<Sheet, { is: 'feed' }> }) {
  const [taps, tapped] = useReducer((n: number) => n + 1, 0), timer = sheet.mode === 'timer';
  // One div for both looks: the switch stays in place, so its pill can slide. Each tap on it starts a new form.
  // The title is made again too, or some browsers leave its text up to a pixel off when the sheet changes height.
  return <><SheetHead key={sheet.mode} title="Feed" />
    <div className={timer ? 'stack' : undefined} style={timer ? undefined : { marginBottom: 16 }}>
      <Segmented aria-label="Kind of feed" choices={MODES} value={sheet.mode} onPick={mode => { openFeed(mode); tapped(); }} />
      {timer && <Timer />}
    </div>
    {sheet.mode !== 'timer' && <EntryForm key={taps} draft={sheet.draft} />}</>;
}

// Follows the log: someone else may switch sides or finish while this is open.
function Timer() {
  const entries = useLog(s => s.data.entries), live = running(entries, 'feed'), next = nextSide(entries);
  const button = (s: Side) => {
    const on = !!live?.runFrom && live.side === s;
    return <GlassButton className={on ? 'on' : ''} aria-pressed={on} onClick={() => side(s)}><b>{SIDE[s]}</b><strong>{live ? <Live text={() => feedClock(live)[s]} /> : '0:00'}</strong><span>{on ? 'Tap to pause' : !live && next === s ? 'Start here' : 'Tap to start'}</span></GlassButton>;
  };
  // New buttons for every change: the colour switches at once, without a fade.
  return <><div className="sides" key={live && [live.id, live.side, live.runFrom, live.left, live.right].join()}>{button('L')}{button('R')}</div>
    {live ? <><GlassButton className="btn" onClick={endFeed}>Finish feed</GlassButton><p className="muted">You can close this. The timer keeps going, and anyone who shares the log can finish it.</p></>
      : <p className="muted">Tap a side to start. Tap the other side to switch.</p>}</>;
}
