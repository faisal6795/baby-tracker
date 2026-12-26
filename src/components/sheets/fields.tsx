// The parts forms are made of. Fields keep their own text; it is read when the form is sent.
import { useRef, type ReactNode } from 'react';
import { local } from '../../lib/entries.ts';
import { MIN } from '../../lib/stats.ts';
import type { Values } from '../../lib/types.ts';
import { useUi } from '../../store/ui.ts';
import { GlassButton } from '../ui/GlassButton.tsx';

// For changes made by a button; typing is noticed by the sheet itself.
export const setDirty = () => useUi.setState({ dirty: true });
export const day = (t: number) => local(t).slice(0, 10);

// `save` gives back what is wrong, or nothing. `after`: what stands below the button.
export function Form({ save, button = 'Save', after, children }: { save: (v: Values) => string | undefined; button?: string; after?: ReactNode; children: ReactNode }) {
  return <form onSubmit={ev => {
    ev.preventDefault();
    const f = ev.currentTarget, error = save(Object.fromEntries(new FormData(f)) as Values);
    // Not React state: the sheet writes "Not saved yet" in the same place, and the next error has to replace it.
    if (error) f.querySelector('.error')!.textContent = error;
  }}>{children}<p className="error" role="alert" /><GlassButton type="submit" className="btn">{button}</GlassButton>{after}</form>;
}

export function When({ name = 'start', text = 'Time', t }: { name?: 'start' | 'end'; text?: string; t?: number | null }) {
  return <label>{text}<input type="datetime-local" name={name} defaultValue={t ? local(t) : ''} max={local(Date.now() + MIN)} required /></label>;
}
export function Num({ name, text, value, ...limits }: { name: string; text: string; value?: number | null; min: number; max: number; step?: number; required?: boolean }) {
  return <label>{text}<input type="number" inputMode="decimal" name={name} defaultValue={value ?? ''} {...limits} /></label>;
}
export function Amount({ value }: { value?: number | null }) {
  const ml = useRef<HTMLInputElement>(null);
  const step = (n: number) => { setDirty(); const i = ml.current!; i.value = String(Math.min(500, Math.max(5, (+i.value || 0) + n))); };
  return <fieldset><legend>Amount in ml</legend><div className="step"><button type="button" aria-label="5 ml less" onClick={() => step(-5)}>−</button><input ref={ml} type="number" inputMode="numeric" name="ml" aria-label="Amount in ml" defaultValue={value ?? ''} min={1} max={500} required /><button type="button" aria-label="5 ml more" onClick={() => step(5)}>+</button></div></fieldset>;
}
export function Choice({ name, text, options, value, required = true }: { name: string; text: string; options: [value: string, label: string][]; value?: string; required?: boolean }) {
  return <fieldset><legend>{text}</legend><div className="choice">{options.map(([v, label]) => <label key={v}><input type="radio" name={name} value={v} defaultChecked={v === value} required={required} /><span>{label}</span></label>)}</div></fieldset>;
}
