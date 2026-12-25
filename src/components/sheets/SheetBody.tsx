import type { Sheet } from '../../store/ui.ts';
import { AppointmentSheet } from './AppointmentSheet.tsx';
import { BabySheet } from './BabySheet.tsx';
import { DiaperSheet } from './DiaperSheet.tsx';
import { EntrySheet } from './EntrySheet.tsx';
import { FeedSheet } from './FeedSheet.tsx';
import { FiltersSheet } from './FiltersSheet.tsx';
import { MoreSheet } from './MoreSheet.tsx';
import { RemindersSheet } from './RemindersSheet.tsx';
import { SettingsSheet } from './SettingsSheet.tsx';
import { VisitSheet } from './VisitSheet.tsx';
import { DoseSheet, VitaminAgainSheet } from './VitaminSheet.tsx';

export function SheetBody({ sheet }: { sheet: Sheet }) {
  switch (sheet.is) {
    case 'feed': return <FeedSheet sheet={sheet} />;
    case 'entry': return <EntrySheet {...sheet} />;
    case 'diaper': return <DiaperSheet />;
    case 'vitaminAgain': return <VitaminAgainSheet given={sheet.given} />;
    case 'dose': return <DoseSheet next={sheet.next} />;
    case 'more': return <MoreSheet />;
    case 'filters': return <FiltersSheet />;
    case 'settings': return <SettingsSheet />;
    case 'baby': return <BabySheet />;
    case 'reminders': return <RemindersSheet />;
    case 'appointment': return <AppointmentSheet draft={sheet.draft} />;
    case 'visit': return <VisitSheet visit={sheet.visit} base={sheet.base} />;
  }
}
