import type { ReactNode } from 'react';
import { usePill } from './usePill.ts';

export interface Choice<T extends string> { value: T; label: ReactNode }

// A switch with a glass pill on the current choice. onPick also hears a tap on the choice that is already on.
export function Segmented<T extends string>({ choices, value, onPick, className = '', ...label }: {
  choices: Choice<T>[]; value: T; onPick: (value: T) => void; className?: string; 'aria-label'?: string; 'aria-labelledby'?: string;
}) {
  const [bar, shown] = usePill({ choices, value });
  return <div ref={bar} className={`seg ${className}`.trim()} role="group" {...label}>
    {shown.choices.map(c => <button key={c.value} type="button" aria-pressed={c.value === shown.value} onClick={() => onPick(c.value)}>{c.label}</button>)}
  </div>;
}
