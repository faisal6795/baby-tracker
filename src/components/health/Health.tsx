import { schedule } from '../../lib/vaccines.ts';
import { useLog } from '../../store/log.ts';
import { useNow } from '../../store/ui.ts';
import { Appointments } from './Appointments.tsx';
import { Growth } from './Growth.tsx';
import { NextVaccines } from './NextVaccines.tsx';
import { Schedule } from './Schedule.tsx';

export function Health() {
  const { settings, visits, appointments, entries } = useLog(s => s.data), now = useNow();
  const all = schedule(settings.dob, visits), next = all.slice(1).find(v => !v.given);
  return <>
    <header className="head"><h1>Health</h1></header>
    <div className="pad health">
      <NextVaccines next={next} now={now} />
      <Appointments list={appointments} now={now} />
      <Growth entries={entries} />
      <Schedule all={all} next={next} now={now} />
    </div>
  </>;
}
