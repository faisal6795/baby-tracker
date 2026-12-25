import { useState } from 'react';
import { canRemind, demo, reminding, startReminders, stopReminders } from '../../store/log.ts';
import { closeSheet, openSheet, toast, useUi } from '../../store/ui.ts';
import { SheetHead } from './SheetHead.tsx';

export function RemindersSheet() {
  return <><SheetHead title="Reminders" />
    <div className="stack"><p><b>Vaccines:</b> 3 days before and on the day, at 8 am.</p><p><b>Appointments:</b> 1 day and 2 hours before.</p>
      {!canRemind ? <p className="muted">{demo ? 'Not available with made-up entries.' : 'Reminders only work in the app on your Home Screen. In Safari, tap Share, then Add to Home Screen, and open the app from its icon.'}</p>
        : Notification.permission === 'denied' ? <p className="muted">Notifications are blocked on this phone. Open the iPhone’s Settings, then Notifications, then Baby Tracker, and turn on Allow Notifications. Then come back here.</p>
        : <Switch />}</div></>;
}

function Switch() {
  const [on] = useState(reminding), [state, setState] = useState<'ready' | 'busy' | 'failed'>('ready');
  async function turnOn() {
    const allowed = Notification.requestPermission(); // first, straight from the tap, or the iPhone refuses to ask
    const { sheetId } = useUi.getState(), stillHere = () => { const now = useUi.getState(); return now.sheetOpen && now.sheetId === sheetId; };
    setState('busy');
    try {
      if (await allowed !== 'granted') { if (stillHere()) openSheet({ is: 'reminders' }); return; }
      await startReminders();
      if (stillHere()) closeSheet();
      toast('Reminders are on. A test one arrives in a few minutes.');
    } catch (err) { console.error(err); setState('failed'); }
  }
  const turnOff = () => { stopReminders(); closeSheet(); toast('Reminders are off on this phone'); };
  return <><p className="error" role="alert">{state === 'failed' && 'That did not work. Check the internet and try again.'}</p>
    {on ? <button className="btn quiet" onClick={turnOff}>Turn off</button>
      : <button className="btn" disabled={state === 'busy'} onClick={turnOn}>{state === 'busy' ? 'Turning on…' : 'Turn on reminders'}</button>}</>;
}
