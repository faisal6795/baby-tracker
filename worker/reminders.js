// Which reminders are due now. No network.
import { toData } from '../src/lib/records.ts';
import { schedule } from '../src/lib/vaccines.ts';
import { MIN, HOUR, addDays, daysBetween } from '../src/lib/stats.ts';

// Cloudflare's clock is UTC, and the shared date code uses the clock it runs on. So vaccine dates are moved to
// India time for the calculation and back afterwards. shortcut: one fixed time zone, without summer time. For another place change both lines below.
const IST = 5.5 * HOUR;
const india = (t, o) => new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', ...o });
const LATE = 2 * HOUR; // still sent this long after its time, so a failed run loses nothing

// records: Map of id -> record. Returns [{ key, title, body, ttl (seconds), only? (one phone's id) }].
export function due(records, now) {
  const data = toData(records), out = [];
  const add = (at, key, text) => { if (at <= now && now < at + LATE) out.push({ key: `${key}-${at}`, ...text() }); };

  for (const { id, start, title, place } of data.appointments) {
    if (start <= now) continue;
    const text = () => ({
      title: `Appointment ${daysBetween(now + IST, start + IST) ? 'tomorrow' : 'today'} at ${india(start, { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase()}`,
      body: [title, place].filter(Boolean).join(', '), ttl: Math.min(6 * HOUR, start - now) / 1000,
    });
    add(start - 24 * HOUR, `${id}-day`, text);
    add(start - 2 * HOUR, `${id}-soon`, text);
  }

  if (data.settings.dob) {
    const saved = data.visits.map(v => ({ ...v, due: v.due && v.due + IST, given: v.given && v.given + IST }));
    for (const v of schedule(data.settings.dob, saved).slice(1)) { // birth doses are not planned from here
      if (v.given) continue;
      const title = `Vaccines at ${v.name.toLowerCase()}`, list = v.list.join(', '), morning = v.due - IST + 8 * HOUR;
      add(addDays(morning, -3), `${v.id}-3days`, () => ({ title, body: `Due on ${india(v.due - IST, { weekday: 'long', day: 'numeric', month: 'long' })}. ${list}`, ttl: 12 * 3600 }));
      add(morning, `${v.id}-today`, () => ({ title, body: `Due today. ${list}`, ttl: 12 * 3600 }));
    }
  }

  // Proof for a phone that has just turned reminders on.
  for (const d of data.devices) add(d.on, `hello-${d.id}`, () => ({ only: d.id, title: 'Reminders are on', body: 'You will hear about vaccines and appointments here.', ttl: 3600 }));
  return { devices: data.devices, reminders: out };
}
