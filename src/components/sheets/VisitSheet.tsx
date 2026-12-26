import { useRef } from 'react';
import { vaccinesAt } from '../../lib/format.ts';
import { saveVisit } from '../../store/actions.ts';
import type { Sheet } from '../../store/ui.ts';
import { day, Form, setDirty } from './fields.tsx';
import { SheetHead } from './SheetHead.tsx';

export function VisitSheet({ visit: v, base }: Omit<Extract<Sheet, { is: 'visit' }>, 'is'>) {
  const given = useRef<HTMLInputElement>(null);
  const recheck = () => given.current!.setCustomValidity(''); // some browsers go on calling an emptied date invalid, and then won't send the form
  return <><SheetHead title={vaccinesAt(v)} />
    <Form save={values => saveVisit(v, base, values)}><p>{v.list.join(', ')}</p>{v.hint && <p className="muted">{v.hint}</p>}
      <label>Due on<input type="date" name="due" defaultValue={day(v.due)} required /></label>
      <label>Given on<input ref={given} type="date" name="given" defaultValue={v.given ? day(v.given) : ''} max={day(Date.now())} onChange={recheck} /></label><button type="button" className="btn quiet" onClick={() => { setDirty(); given.current!.value = v.given ? '' : day(Date.now()); recheck(); }}>{v.given ? 'Not given yet' : 'Given today'}</button>
      <label>Note<textarea name="note" maxLength={2000} rows={2} placeholder="Brand, batch number, reaction" defaultValue={v.note} /></label>
    </Form></>;
}
