import type { KeyboardEvent, ReactNode } from 'react';
import { Lens, Pill } from '../glass/Glass.tsx';

export interface Choice<T extends string> { value: T; label: ReactNode }

// Arrow keys go from choice to choice, as in any group of radio buttons.
function arrows(ev: KeyboardEvent<HTMLElement>) {
  const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[ev.key], all = [...ev.currentTarget.querySelectorAll<HTMLElement>('[role=radio]')];
  if (!step) return;
  ev.preventDefault();
  const next = all.at((all.indexOf(ev.target as HTMLElement) + step) % all.length)!;
  next.focus(); next.click();
}

// A switch with a glass drop on the current choice. onPick also hears a tap on the choice that is already on.
export function Segmented<T extends string>({ choices, value, onPick, className = '', ...label }: {
  choices: Choice<T>[]; value: T; onPick: (value: T) => void; className?: string; 'aria-label'?: string; 'aria-labelledby'?: string;
}) {
  return <div className={`seg ${className}`.trim()} role="radiogroup" onKeyDown={arrows} {...label}><Lens value={value} />
    {choices.map(c => <button key={c.value} type="button" role="radio" aria-checked={c.value === value} tabIndex={c.value === value ? 0 : -1} onClick={() => onPick(c.value)}>
      {c.value === value && <Pill />}<span>{c.label}</span></button>)}
  </div>;
}
