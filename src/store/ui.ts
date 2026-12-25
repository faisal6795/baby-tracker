// What is open on this phone right now. Nothing here is synced.
import { create } from 'zustand';
import type { AppointmentDraft, Draft, Entry, EntryType, SavedVisit } from '../lib/types.ts';
import type { Visit } from '../lib/vaccines.ts';

export const TABS = ['home', 'history', 'charts', 'health'] as const;
export type Tab = (typeof TABS)[number];
export type Range = 'day' | 'week' | 'month';
export type ChartKind = 'bar' | 'line';
export type FeedMode = 'timer' | 'past' | 'bottle';
export type Sheet =
  | { is: 'feed'; mode: 'timer' }
  | { is: 'feed'; mode: 'past' | 'bottle'; draft: Draft }
  | { is: 'entry'; draft: Draft; base?: Entry; question?: string } // base: the entry as it was when opened, so saving sends only what was changed here
  | { is: 'diaper' } | { is: 'vitaminAgain'; given: Entry } | { is: 'dose'; next: 'log' | 'set' }
  | { is: 'more' } | { is: 'filters' } | { is: 'settings' } | { is: 'baby' } | { is: 'reminders' }
  | { is: 'appointment'; draft: AppointmentDraft } | { is: 'visit'; visit: Visit; base?: SavedVisit };
export interface Action { label: string; run: () => void }

interface Ui {
  tab: Tab;
  heading: Tab | null; // the tab that was tapped, until its page is drawn
  filter: EntryType | 'all'; older: number; // days shown in History besides today
  range: Range; back: number; kind: ChartKind;
  allVisits: boolean;
  sheet: Sheet | null; sheetOpen: boolean; sheetId: number; // the last sheet stays while it closes; the id is new for each one, so a form never keeps another form's text
  dirty: boolean; // something was typed in the open sheet
  toast: { id: number; text: string; actions: Action[] } | null;
  draws: number; // counts openings and changes of a page: its charts and petals grow then, and only then
  tick: number; // counts the minutes, so "20 min ago" moves on
}
export const useUi = create<Ui>()(() => ({
  tab: 'home', heading: null, filter: 'all', older: 2, range: 'week', back: 0,
  kind: typeof window !== 'undefined' && localStorage.getItem('chart') === 'line' ? 'line' : 'bar',
  allVisits: false, sheet: null, sheetOpen: false, sheetId: 0, dirty: false, toast: null, draws: 0, tick: 0,
}));
const set = useUi.setState;

// The time now, for a component that has to be drawn again every minute.
export function useNow() { useUi(s => s.tick); return Date.now(); }
export const redraw = (more: Partial<Ui> = {}) => set(s => ({ ...more, draws: s.draws + 1 }));

export function openSheet(sheet: Sheet) {
  // From Timer to Past feed or Bottle it stays the same sheet, so the pill of its switch can slide.
  set(s => ({ sheet, sheetOpen: true, sheetId: s.sheetOpen && s.sheet?.is === 'feed' && sheet.is === 'feed' ? s.sheetId : s.sheetId + 1, dirty: false, toast: null }));
}
export function closeSheet() { set({ sheetOpen: false }); }

let timer: ReturnType<typeof setTimeout>;
export function toast(text: string, actions: Action[] = [], ms = 7000) {
  clearTimeout(timer);
  set(s => ({ toast: { id: (s.toast?.id ?? 0) + 1, text, actions } }));
  timer = setTimeout(() => set({ toast: null }), ms);
}
export function setKind(kind: ChartKind) { localStorage.setItem('chart', kind); redraw({ kind }); }
