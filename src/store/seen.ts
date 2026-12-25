// Which entries were already on screen, so only a new one slides in.
import { useLog } from './log.ts';

let known: Set<string> | null = null; // null until the first page is drawn
export const isNew = (id: string) => known !== null && !known.has(id);
export function markSeen() { known = new Set(useLog.getState().data.entries.map(e => e.id)); }
