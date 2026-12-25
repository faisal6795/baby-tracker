import { local } from '../../lib/entries.ts';
import type { AppointmentDraft } from '../../lib/types.ts';
import { deleteAppointment, saveAppointment } from '../../store/actions.ts';
import { Form } from './fields.tsx';
import { SheetHead } from './SheetHead.tsx';

export function AppointmentSheet({ draft: a }: { draft: AppointmentDraft }) {
  return <><SheetHead title={a.id ? 'Edit appointment' : 'New appointment'} />
    <Form save={v => saveAppointment(a, v)} button="Save appointment" after={a.id && <button type="button" className="btn danger" onClick={() => deleteAppointment(a)}>Delete appointment</button>}>
      <label>What is it for?<input name="title" defaultValue={a.title} placeholder="For example, check-up" required /></label>
      <label>Date and time<input type="datetime-local" name="start" defaultValue={local(a.start)} required /></label><label>Doctor or place<input name="place" defaultValue={a.place} /></label>
      <label>Note<textarea name="note" maxLength={2000} rows={3} placeholder="Questions to ask" defaultValue={a.note} /></label>
    </Form></>;
}
