import { useState, type ReactNode } from 'react';
import { local } from '../../lib/entries.ts';
import type { Gate, Values } from '../../lib/types.ts';
import { logIn, saveBaby, saveMe } from '../../store/actions.ts';
import { GlassButton } from '../ui/GlassButton.tsx';

type Send = (v: Values) => string | undefined | Promise<string | undefined>; // gives back what is wrong
function GateForm({ title, text, button, send, children }: { title: string; text: string; button: string; send: Send; children: ReactNode }) {
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  return <><h1>{title}</h1><p className="muted">{text}</p><form onSubmit={async ev => {
    ev.preventDefault();
    const values = Object.fromEntries(new FormData(ev.currentTarget)) as Values;
    setBusy(true); setError('');
    setError(await send(values) ?? ''); setBusy(false);
  }}>{children}<p className="error" role="alert">{error}</p><GlassButton type="submit" className="btn" disabled={busy}>{button}</GlassButton></form></>;
}
const Message = ({ title, text }: { title: string; text: string }) =>
  <><h1>{title}</h1><p className="muted">{text}</p><GlassButton className="btn" onClick={() => location.reload()}>Try again</GlassButton></>;
const yourName = <label>Your name<input name="me" autoComplete="given-name" required /></label>;

// Shown instead of the app until this phone is logged in and set up. Each form has its own key, so nothing typed in one shows up in the next.
export function GateScreen({ gate }: { gate: Exclude<Gate, null | 'loading'> }) {
  switch (gate) {
    case 'offline': return <Message title="No connection" text="The app needs the internet the first time it opens." />;
    case 'denied': return <Message title="Can’t open the log" text="The database refused this account. In Firebase, check that this account’s User UID is in the Firestore rules, then try again." />;
    case 'login': return <GateForm key={gate} title="Baby Tracker" text="Log in once. This device stays logged in." button="Log in" send={logIn}>
      <label>Email<input type="email" name="email" autoComplete="username" required /></label><label>Password<input type="password" name="password" autoComplete="current-password" required /></label></GateForm>;
    case 'setup': return <GateForm key={gate} title="Set up the log" text="You only do this once. Everyone who shares the log gets it too." button="Start" send={saveBaby}>
      <label>Baby’s name<input name="name" autoComplete="off" required /></label><label>Date of birth<input type="date" name="dob" max={local(Date.now()).slice(0, 10)} required /></label>{yourName}</GateForm>;
    case 'name': return <GateForm key={gate} title="Who is this?" text="Your name shows next to the entries you add." button="Continue" send={saveMe}>{yourName}</GateForm>;
  }
}
