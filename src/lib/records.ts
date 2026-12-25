// How saved records become app data, and what gets sent. No DOM, no network.
import type { Data, List } from './types.ts';

// A record is { list: 'entries' | 'appointments' | 'visits' | 'devices' | 'settings', deleted, ...fields }, keyed by id.
export interface Stored { list?: List | 'settings'; deleted?: boolean; [field: string]: unknown }
// What the database holds is trusted to have the right shape: only this app writes it.
export function toData(records: Map<string, Stored>, uid?: string): Data {
  const data = { entries: [], appointments: [], visits: [], devices: [], settings: {} } as unknown as Data;
  for (const [id, { list, deleted, ...fields }] of records) {
    if (deleted || !list || !data[list]) continue;
    if (list === 'settings') { const s = fields as unknown as { name: string; dob: string; people?: Record<string, string> }; data.settings = { ...s, dob: +new Date(`${s.dob}T00:00`), me: s.people?.[uid ?? ''] }; }
    else (data[list] as unknown[]).push({ ...fields, id });
  }
  data.entries.sort((a, b) => b.start - a.start);
  return data;
}

// Only what the person changed since they opened the form, so a note added on one phone
// never undoes a wake-up tapped on the other.
export const changes = (base: object, item: object) => Object.fromEntries(Object.entries(item).filter(([k, v]) => k !== 'id' && v !== undefined && !Object.is(v, (base as Record<string, unknown>)[k])));

// The latest time the server gave any change. Unsent changes have no time yet.
export const newest = (mark: number, times: number[]) => times.reduce((m, t) => (t > m ? t : m), mark);
