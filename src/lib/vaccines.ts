import { addDays, dayStart, dueDate } from './stats.ts';
import type { SavedVisit } from './types.ts';

// IAP-ACVIP Immunization Timetable 2025, Indian Pediatrics 2026;63:311-324, Table 2 and Fig. 1.
// `gap`: at least this many days after the visit before it.
const FLU = 'The doctor may pick a different month, usually before the rainy season.';
export interface PlannedVisit { id: string; name: string; w?: number; m?: number; gap?: number; list: string[]; hint?: string }
export interface Visit extends PlannedVisit { due: number; planned: number; moved: boolean; given: number | null; note: string }
export const VISITS: PlannedVisit[] = [
  { id: 'birth', name: 'Birth', w: 0, list: ['BCG', 'Oral polio', 'Hepatitis B 1'] },
  { id: 'w6', name: '6 weeks', w: 6, list: ['DTP 1', 'Polio injection 1', 'Hib 1', 'Hepatitis B 2', 'Rotavirus 1', 'Pneumococcal 1'] },
  { id: 'w10', name: '10 weeks', w: 10, gap: 28, list: ['DTP 2', 'Polio injection 2', 'Hib 2', 'Hepatitis B 3', 'Rotavirus 2', 'Pneumococcal 2'] },
  { id: 'w14', name: '14 weeks', w: 14, gap: 28, list: ['DTP 3', 'Polio injection 3', 'Hib 3', 'Hepatitis B 4', 'Rotavirus 3', 'Pneumococcal 3'], hint: 'Some rotavirus brands need only 2 doses. Hepatitis B 4 applies when it is part of a combined vaccine.' },
  { id: 'm6', name: '6 months', m: 6, list: ['Flu 1', 'Typhoid'], hint: 'Typhoid can be given any time from 6 to 9 months.' },
  { id: 'm7', name: '7 months', m: 7, gap: 28, list: ['Flu 2'] },
  { id: 'm9', name: '9 months', m: 9, list: ['MMR 1'] },
  { id: 'm12', name: '12 months', m: 12, list: ['Hepatitis A 1'] },
  { id: 'm15', name: '15 months', m: 15, list: ['MMR 2', 'Chickenpox 1', 'Pneumococcal booster'] },
  { id: 'm16', name: '16 to 18 months', m: 16, list: ['DTP booster 1', 'Hib booster', 'Polio booster 1'] },
  { id: 'm18', name: '18 to 19 months', m: 18, list: ['Hepatitis A 2', 'Chickenpox 2'], hint: 'Hepatitis A 2 is only needed with the inactivated vaccine.' },
  { id: 'm19', name: '19 months', m: 19, list: ['Yearly flu'], hint: FLU },
  { id: 'm31', name: '2 years 7 months', m: 31, list: ['Yearly flu'], hint: FLU },
  { id: 'm43', name: '3 years 7 months', m: 43, list: ['Yearly flu'], hint: FLU },
  { id: 'y4', name: '4 to 6 years', m: 48, list: ['DTP booster 2', 'Polio booster 2', 'MMR 3'] },
  { id: 'm55', name: '4 years 7 months', m: 55, list: ['Yearly flu'], hint: FLU },
];

// `saved`: [{ id, due?, given?, note? }]. A date you set yourself always wins.
export function schedule(dob: number, saved: SavedVisit[]) {
  let before: Visit | undefined;
  return VISITS.map((v): Visit => {
    const o = saved.find(x => x.id === v.id);
    let planned = dueDate(dob, v);
    if (v.gap && before) planned = Math.max(planned, addDays(dayStart(before.given ?? before.due), v.gap));
    const moved = planned !== dueDate(dob, v);
    return before = { ...v, due: o?.due ?? planned, planned, moved: moved && !o?.due, given: o?.given ?? null, note: o?.note ?? '' };
  });
}
