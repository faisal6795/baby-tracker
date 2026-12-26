import { saveDiaper } from '../../store/actions.ts';
import { GlassButton } from '../ui/GlassButton.tsx';
import { SheetHead } from './SheetHead.tsx';

export function DiaperSheet() {
  return <><SheetHead title="Diaper" />
    <div className="big3"><GlassButton onClick={() => saveDiaper('wet')}>Wet</GlassButton><GlassButton onClick={() => saveDiaper('dirty')}>Dirty</GlassButton><GlassButton onClick={() => saveDiaper('both')}>Both</GlassButton></div>
    <p className="muted" style={{ marginTop: 14 }}>Saves with the time now. You can change it after.</p></>;
}
