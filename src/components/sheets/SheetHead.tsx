import { closeSheet } from '../../store/ui.ts';

// showModal() puts the focus here, not on a field, so no keyboard jumps up. React's autoFocus doesn't write the attribute it looks for.
const focusFirst = (h: HTMLElement | null) => h?.setAttribute('autofocus', '');

export function SheetHead({ title }: { title: string }) {
  return <div className="sheet-head"><h2 id="sheet-title" tabIndex={-1} ref={focusFirst}>{title}</h2><button className="link" onClick={closeSheet}>Close</button></div>;
}
