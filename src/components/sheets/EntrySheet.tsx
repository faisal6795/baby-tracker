import { useState } from 'react';
import { latest } from '../../lib/entries.ts';
import { clock, date } from '../../lib/format.ts';
import type { Draft } from '../../lib/types.ts';
import { deleteEntry, MOST, saveEntry, titleOf } from '../../store/actions.ts';
import type { Sheet } from '../../store/ui.ts';
import { Amount, Choice, Form, Num, setDirty, When } from './fields.tsx';
import { SheetHead } from './SheetHead.tsx';
import { useLogOnce } from './useLogOnce.ts';

type Props = Omit<Extract<Sheet, { is: 'entry' }>, 'is'>;

export function EntrySheet(props: Props) {
  const { id, type } = props.draft;
  return <><SheetHead title={id ? `Edit ${titleOf(type).toLowerCase()}` : titleOf(type)} /><EntryForm {...props} /></>;
}

export function EntryForm({ draft, base, question }: Props) {
  const [e, setDraft] = useState(draft), only = e.type === 'note'; // a note's text is the entry, so it comes first
  const words = <label>Note<textarea name="note" maxLength={2000} rows={only ? 4 : 2} required={only} defaultValue={e.note ?? ''} /></label>;
  return <Form save={v => saveEntry(e, base, v)} after={e.id && <><p className="muted">{e.by ? `Logged by ${e.by}` : 'From your previous app'}</p><button type="button" className="btn danger" onClick={() => deleteEntry(e)}>Delete entry</button></>}>
    {question && <p>{question}</p>}
    {only && words}
    <Fields e={e} change={setDraft} />
    {!only && words}
  </Form>;
}

function Fields({ e, change }: { e: Draft; change: (e: Draft) => void }) {
  switch (e.type) {
    // The time stays in its place, so it keeps what was typed when details are added.
    case 'feed': return <>{e.mode ? <FeedDetails e={e} /> : <AddDetails e={e} change={change} />}<When text={e.mode === 'breast' ? 'Started' : undefined} t={e.start} /></>;
    case 'sleep': return <><When text="Fell asleep" t={e.start} />{!(e.id && e.end === null) && <When name="end" text="Woke up" t={e.end} />}</>;
    case 'diaper': return <><Choice name="kind" text="What was it?" options={[['wet', 'Wet'], ['dirty', 'Dirty'], ['both', 'Both']]} value={e.kind} required={!e.id || !!e.kind} /><When t={e.start} /></>;
    case 'pump': return <><Amount value={e.ml} /><Num name="minutes" text="Minutes (optional)" value={e.minutes} min={0} max={180} /><When t={e.start} /></>;
    case 'vitd': return <><Dose e={e} /><When t={e.start} /></>;
    case 'med': return <><Medicine e={e} /><Dose e={e} /><When t={e.start} /></>;
    case 'growth': return <><Num name="kg" text="Weight in kg" value={e.kg} step={0.01} min={0.5} max={40} />
      <div className="two"><Num name="cm" text="Length in cm" value={e.cm} step={0.1} min={20} max={130} /><Num name="head" text="Head in cm" value={e.head} step={0.1} min={20} max={60} /></div><When t={e.start} /></>;
    case 'tummy': return <><Num name="minutes" text="Minutes" value={e.minutes} min={1} max={120} required /><When t={e.start} /></>;
    case 'bath': case 'note': return <When t={e.start} />;
  }
}

function FeedDetails({ e }: { e: Draft }) {
  if (e.mode === 'bottle') return <Amount value={e.ml} />;
  if (e.id && e.end === null) return <p className="muted">The timer is running. You can change the minutes after you finish the feed.</p>;
  return <><div className="two"><Num name="left" text="Left minutes" value={Math.round((e.left || 0) / 60)} min={0} max={MOST} /><Num name="right" text="Right minutes" value={Math.round((e.right || 0) / 60)} min={0} max={MOST} /></div>
    <Choice name="first" text="Started on" options={[['L', 'Left'], ['R', 'Right']]} value={e.first} /></>;
}

// Feeds from the previous app don't say breast or bottle.
function AddDetails({ e, change }: { e: Draft; change: (e: Draft) => void }) {
  const add = (button: HTMLButtonElement, details: Partial<Draft>) => { button.form!.querySelector('.error')!.textContent = ''; setDirty(); change({ ...e, ...details }); };
  return <fieldset><legend>Add details (optional)</legend><div className="two">
    <button type="button" className="btn quiet" onClick={ev => add(ev.currentTarget, { mode: 'breast', left: 0, right: 0, first: 'L' })}>Breast</button>
    <button type="button" className="btn quiet" onClick={ev => add(ev.currentTarget, { mode: 'bottle', ml: 60 })}>Bottle</button></div></fieldset>;
}

const Dose = ({ e }: { e: Draft }) => <label>Dose<input name="dose" defaultValue={e.dose ?? ''} required /></label>;

function Medicine({ e }: { e: Draft }) {
  const { entries } = useLogOnce(), last = latest(entries, 'med', x => x.id !== e.id);
  return <>{last && <p className="muted">{`Last given: ${last.name ?? ''}, ${last.dose ?? ''}, ${date(last.start)} at ${clock(last.start)} ${last.by ? ` by ${last.by}` : ''}.`}</p>}
    <label>Medicine<input name="name" defaultValue={e.name ?? ''} list="meds" required /></label>
    <datalist id="meds">{[...new Set(entries.filter(x => x.type === 'med').map(x => x.name))].map(n => <option key={n} value={n} />)}</datalist></>;
}
