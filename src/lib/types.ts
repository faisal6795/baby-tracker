export type Side = 'L' | 'R';
export type EntryType = 'feed' | 'sleep' | 'diaper' | 'pump' | 'vitd' | 'med' | 'growth' | 'tummy' | 'bath' | 'note';

// As stored: one flat shape, where `type` decides which fields are used. Entries from the previous app miss some of them.
export interface Entry {
  id: string; type: EntryType; start: number;
  end?: number | null; // null: still running (sleep, feed)
  note?: string; by?: string;
  mode?: 'breast' | 'bottle'; left?: number; right?: number; first?: Side; side?: Side; runFrom?: number | null; // seconds per side
  ml?: number | null; minutes?: number | null;
  kind?: 'wet' | 'dirty' | 'both';
  dose?: string; name?: string;
  kg?: number | null; cm?: number | null; head?: number | null;
}
// An entry in a form: new ones have no id yet, and the time may still be open.
export type Draft = Omit<Entry, 'id' | 'start'> & { id?: string; start: number | null };
export interface Appointment { id: string; title: string; place: string; note: string; start: number }
export type AppointmentDraft = Omit<Appointment, 'id'> & { id?: string };
export interface SavedVisit { id: string; due?: number; given?: number | null; note?: string }
export interface Device { id: string; token: string; on: number }
export interface Settings { name: string; dob: number; vitd?: string; me?: string; people?: Record<string, string> }
export interface Data { entries: Entry[]; appointments: Appointment[]; visits: SavedVisit[]; devices: Device[]; settings: Settings }
export type List = 'entries' | 'appointments' | 'visits' | 'devices';
// The screen shown instead of the app, or null.
export type Gate = 'loading' | 'login' | 'setup' | 'name' | 'denied' | 'offline' | null;
export type Values = Record<string, string>; // what a form holds
