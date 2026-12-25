import { saveDiaper } from '../../store/actions.ts';
import { SheetHead } from './SheetHead.tsx';

export function DiaperSheet() {
  return <><SheetHead title="Diaper" />
    <div className="big3"><button onClick={() => saveDiaper('wet')}>Wet</button><button onClick={() => saveDiaper('dirty')}>Dirty</button><button onClick={() => saveDiaper('both')}>Both</button></div>
    <p className="muted" style={{ marginTop: 14 }}>Saves with the time now. You can change it after.</p></>;
}
