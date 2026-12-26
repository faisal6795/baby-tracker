import { clock } from '../../lib/format.ts';
import type { Entry } from '../../lib/types.ts';
import { logVitamin, saveDose } from '../../store/actions.ts';
import { closeSheet } from '../../store/ui.ts';
import { Form } from './fields.tsx';
import { SheetHead } from './SheetHead.tsx';
import { useLogOnce } from './useLogOnce.ts';
import { GlassButton } from '../ui/GlassButton.tsx';

export function VitaminAgainSheet({ given }: { given: Entry }) {
  return <><SheetHead title="Already given today" />
    <div className="stack"><p>{`${given.by ?? ''} logged ${given.dose ?? ''} at ${clock(given.start)}.`}</p><GlassButton className="btn" onClick={closeSheet}>Don’t log another</GlassButton><button className="btn quiet" onClick={() => { closeSheet(); logVitamin(); }}>Log another dose</button></div></>;
}

// next: 'log' when the first dose is about to be logged, 'set' from Settings.
export function DoseSheet({ next }: { next: 'log' | 'set' }) {
  const { settings } = useLogOnce();
  return <><SheetHead title="Vitamin D dose" />
    <Form save={v => saveDose(next, v)} button="Save dose"><label>Dose your doctor prescribed<input name="dose" defaultValue={settings.vitd ?? ''} placeholder="For example, 400 IU" required /></label></Form></>;
}
