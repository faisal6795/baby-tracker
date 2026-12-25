import { useState } from 'react';
import { logOut } from '../../store/actions.ts';
import { demo, reminding } from '../../store/log.ts';
import { openSheet } from '../../store/ui.ts';
import { lookAgain } from '../glass/lookAgain.ts';
import { Segmented, type Choice } from '../ui/Segmented.tsx';
import { SheetHead } from './SheetHead.tsx';
import { useLogOnce } from './useLogOnce.ts';

const THEMES: Choice<string>[] = [{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }];

export function SettingsSheet() {
  const { settings } = useLogOnce(), [theme, setTheme] = useState(() => localStorage.getItem('theme') ?? 'system');
  const pick = (t: string) => { localStorage.setItem('theme', t); applyTheme(); lookAgain(); setTheme(t); };
  return <><SheetHead title="Settings" />
    <div className="menu"><button onClick={() => openSheet({ is: 'dose', next: 'set' })}>Vitamin D dose<small>{settings.vitd || 'Not set'}</small></button>
      <button onClick={() => openSheet({ is: 'baby' })}>Baby details<small>{settings.name}</small></button>
      <div className="row"><span id="theme-name">Theme</span><Segmented aria-labelledby="theme-name" choices={THEMES} value={theme} onPick={pick} /></div>
      <button onClick={() => openSheet({ is: 'reminders' })}>Reminders on this phone<small>{reminding() ? 'On' : 'Off'}</small></button>
      {!demo && <button onClick={logOut}>Log out<small>{settings.me}</small></button>}</div>
    {demo && <p className="muted" style={{ marginTop: 14 }}>Made-up entries. New ones are lost when the page reloads.</p>}</>;
}
