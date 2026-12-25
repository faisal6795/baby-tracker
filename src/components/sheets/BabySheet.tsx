import { saveBaby } from '../../store/actions.ts';
import { day, Form } from './fields.tsx';
import { SheetHead } from './SheetHead.tsx';
import { useLogOnce } from './useLogOnce.ts';

export function BabySheet() {
  return <><SheetHead title="Baby details" /><Form save={saveBaby}><BabyFields {...useLogOnce().settings} /></Form></>;
}

// Also on the screen that sets up the log.
export function BabyFields({ name = '', dob }: { name?: string; dob?: number }) {
  return <><label>Baby’s name<input name="name" defaultValue={name} autoComplete="off" required /></label>
    <label>Date of birth<input type="date" name="dob" defaultValue={dob ? day(dob) : ''} max={day(Date.now())} required /></label></>;
}
