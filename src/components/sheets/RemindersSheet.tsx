import { useState } from 'react';
import { canRemind, demo, reminding, startReminders, stopReminders } from '../../store/log.ts';
import { closeSheet, openSheet, toast, useUi } from '../../store/ui.ts';
import { SheetHead } from './SheetHead.tsx';
import { GlassButton } from '../ui/GlassButton.tsx';

export function RemindersSheet() {
  return <><SheetHead title="Reminders" />
    <div className="stack"><p><b>Vaccines:</b> 3 days before and on the day, at 8 am.</p><p><b>Appointments:</b> 1 day and 2 hours before.</p>
      {!canRemind ? <p className="muted">{demo ? 'Not available with made-up entries.' : 'Reminders can’t be turned on in this browser window. Install the app from the browser’s menu (Install, or Add to Home Screen), then open it from its icon.'}</p>
        : Notification.permission === 'denied' ? <p className="muted">Notifications are blocked on this device. Allow them for Baby Tracker in the settings of your device or browser, then come back here.</p>
        : <Switch />}</div></>;
}

function Switch() {
  const [on] = useState(reminding), [state, setState] = useState<'ready' | 'busy' | 'failed'>('ready');
  async function turnOn() {
    const allowed = Notification.requestPermission(); // first, straight from the tap, or some browsers refuse to ask
    const { sheetId } = useUi.getState(), stillHere = () => { const now = useUi.getState(); return now.sheetOpen && now.sheetId === sheetId; };
    setState('busy');
    try {
      if (await allowed !== 'granted') { if (stillHere()) openSheet({ is: 'reminders' }); return; }
      await startReminders();
      if (stillHere()) closeSheet();
      toast('Reminders are on. A test one arrives in a few minutes.');
    } catch (err) { console.error(err); setState('failed'); }
  }
  const turnOff = () => { stopReminders(); closeSheet(); toast('Reminders are off on this device'); };
  return <><p className="error" role="alert">{state === 'failed' && 'That did not work. Check the internet and try again.'}</p>
    {on ? <button className="btn quiet" onClick={turnOff}>Turn off</button>
      : <GlassButton className="btn" disabled={state === 'busy'} onClick={turnOn}>{state === 'busy' ? 'Turning on…' : 'Turn on reminders'}</GlassButton>}</>;
}
