# Baby tracker: design (approved 2026-12-23)

What the app does and why. The technical parts were updated for the move to Next.js, which has [its own design](2026-12-25-nextjs-design.md).

## Why
Two parents log a newborn's day on their own iPhones and always see the same, current picture. Entries happen one-handed, often at night.

## Goals
- Log feeds (left/right timer, bottles of pumped milk), pumping, diapers, sleep, vitamin D, medicine, growth, tummy time, bath.
- A note on its own, added under More at any time of day.
- Notes, editable times, and who logged it on every entry.
- Separate Sleep and Wake up buttons. Wake up saves the length. With no sleep running, Wake up asks for the start time.
- Vitamin D: dose entered once, then one tap. Home shows given or not given today. A second dose the same day asks first.
- Appointments: reminders 1 day and 2 hours before.
- Vaccines: IAP 2025 chart from the date of birth, reminders 3 days before and on the day, both at 8 am. Dates editable. Birth doses are confirmed from the doctor's card.
- Charts by day, week and month, compared with the previous period.

## Not included
Import and CSV export (removed on 24 Dec 2026, after the previous app's entries were added), formula, solids, temperature, vaccines after age 6, more than one baby.

## Constraints
- Free services only, no card on file.
- Used in India on two iPhones, installed to the Home Screen (needed for notifications).
- Two accounts only. Data readable by those two accounts and nobody else.

## Approaches considered
- **Firebase free plan + Cloudflare Worker for scheduled reminders (chosen).** Sync and offline writes are built in, no card for Firebase.
- Supabase: blocked on Jio, Airtel and ACT in early 2026; offline writes would be hand-built.
- Firebase only: scheduled functions need the paid plan.

## How it is built
- Next.js App Router, React and TypeScript, built into plain files (`output: 'export'`). One page; the tabs are state.
- Two Zustand stores: `src/store/log.ts` is the only file that knows where entries live, `src/store/ui.ts` holds what is open.
- `src/lib/entries.ts` turns taps and form values into entries, `src/lib/vaccines.ts` works out visit dates, `src/lib/stats.ts` holds the calculations. All are covered by `test/`.
- A running sleep or feed is an entry with no end time, so either phone can finish it.
- Overlapping sleeps are merged before totals. Sleep across midnight is split between the two days. Night is 7 pm to 7 am.

## Look
- The top panel is the sky: daylight when the baby is awake, night when asleep. It is the one bold element.
- Inside it, 24 petals for the last 24 hours on a clock face, midnight at the top and noon at the bottom. Each fills by how much of that clock hour was slept; dots outside are feeds; the outlined petal is the hour now. The Day chart keeps the 24-hour ring, turned the same way.
- Swiping left or right moves between the four tabs. Buttons, new entries and charts have short animations, all off when the phone asks for reduced motion.
- App icon: a sleeping baby on sky blue, drawn in `tools/icon.svg`.
- A chart week runs Sunday to Saturday.
- Charts can switch between bars and lines. The choice is remembered on each phone.
- History opens on the last 3 days with entries. "Show more data" adds one earlier day per tap and goes away when everything is shown. It stays as it was left until the app is closed.
- Pulling down at the top of any tab reconnects to the database and opens a newer version of the app if there is one.
- Both parents get a kind message with a small animated drawing on every 3rd opening and every 3rd refresh, counted apart on each phone. Coming back to the app counts as opening it. If someone is already tapping, it waits for the next one. The words are in `src/lib/cheer.ts`. `?demo&cheer` shows one every time.
- Health has one card, for the next vaccines. Appointments, growth and the schedule sit below it.
- System rounded typeface (loads offline), flat tints per activity, light, dark or the phone's setting, chosen on each phone.

## Liquid glass (added 2026-12-24)
- From https://github.com/bilalgursen/liquid-glass (MIT). Its React components are used as they are, from `src/components/glass`.
- The kit's glass: settings button, Home tiles, main buttons on pages. They stay in place.
- Glass made in the CSS (see-through, blurred, a light rim): tab bar, sheets, kind-words popup, saved message, and every switch (sleep/awake, theme, bars/lines, day/week/month, kind of feed). These move or open, and the kit draws them late, soft and in about a second, which felt jittery on the iPhones.
- The pill of the tab bar and the switches slides in 0.3 s and can be dragged. A tapped tab lights up first; its page is drawn right after.
- Sleep/awake on Home: the pill sits on the current state, a tap or a drag changes it. Tapping Awake while awake adds a sleep that was forgotten. Waking after more than 16 hours asks for the real time first; finishing a feed with more than 120 minutes on a side asks for the real minutes. A feed paused for over an hour ends with its own minutes when a side is tapped again, and that tap starts the next feed.
- Plain on purpose: lists, charts, cards, petals, form fields, buttons inside sheets.
- All colours stay those of the theme. The kit's shading and landing light are off, because they turn the pastels grey and the greys blue.
- Glass loads after the first drawing. Without it or without WebGL the same shapes show in plain colours.

## Top edge on iPhones (added 2026-12-24)
- iOS 27 is reported to blur the top of a page that has no solid fixed strip there (not confirmed on our phones). `#top` is that strip; it takes the colour of the sky or the page under it.
- Some iPhones report no room for their clock to Home Screen apps. `clockRoom` then makes 62 px of room.

## Loading screen (added 2026-12-24)
- Part of the page itself, made during the build, so it shows before any code or data arrives: the baby from the icon inside Home's petal clock, with light running round the petals. Night sky and closed eyes if the baby was asleep last time, day sky and open eyes if awake.
- When the data is there, the clock glides to its place on Home and the sky rolls up. It never waits on purpose, and taps work during the move.
- After 8 seconds it says that the internet looks slow. With reduced motion only the light changes.

## Build order
1. Clickable design, 2. login and sync, 3. import, 4. appointments, vaccines and reminders, 5. charts, 6. test on both iPhones.

Entries from another app miss some details (feed side, length, amount, wet or dirty, who logged it). These stay empty and show as "not noted".

Vaccine source: IAP-ACVIP Immunization Timetable 2025, Indian Pediatrics 2026;63:311-324, Table 2.

## Sync
- `src/store/log.ts` keeps one Firestore collection, `log`. Every record has a `list` (entries, appointments, visits, settings), an `updatedAt` set by the server and a `deleted` mark.
- Each phone holds a full copy. After the first complete download it asks only for records changed since its last visit, because reopening a full listener after 30 minutes is billed as reading everything again.
- Saving sends only the fields changed since the form was opened. Deleting sets the mark, so the other phone hears about it.
- The baby's name and date of birth live in the database, never in the repo or the published files. `test/private.test.js` checks this against `.env` and `private/words.txt`.
- For trials on the Mac: `?demo` uses made-up data and no network; `?space=test` uses a separate collection.
- `public/sw.js` keeps the app files on the phone. After each build `tools/finish.mjs` writes the list of files and a new version into `out/sw.js`, and stops if a file is missing.
- Built files get new names when they change, and the website keeps only the newest. So a phone also keeps the version before the current one, for a page that was open during an update.
- Firebase settings come from `.env`. `tools/rules.mjs` writes `firestore.rules` from it; Git ignores both.

## Reminders
- After changing `vaccines.ts`, `records.ts` or `stats.ts` in `src/lib`, publish the worker too (`npx wrangler@latest deploy` in `worker/`): it carries its own copy.
- `worker/` runs on Cloudflare every 5 minutes. `reminders.js` decides what is due and is covered by `test/`; `index.js` reads Firestore and sends through Firebase Cloud Messaging. The project ID comes from its key, `SERVICE_ACCOUNT`.
- It reads settings, appointments, visits and devices only, about 6,000 reads a day for 20 records out of the free 50,000.
- Each phone that turns reminders on is a record in the `devices` list. After a message is accepted, a mark in the `sent` collection stops it going out twice. A failed one is tried again for 2 hours.
- Messages show the vaccine names, or the appointment's title and place, on the lock screen. They never contain the baby's name.

## Tests
- `npm run deploy` first builds, which also checks the types, and runs `npm test`. If either fails, nothing is published.
- `npm test`: `sync.test.js` runs the real sync code against a pretend Firebase, `reminders.test.js` the whole Worker against a pretend Google, `publish.test.js` the offline files and the database rules, `private.test.js` looks for private details.
- `npm run e2e` runs every flow in real browsers with made-up entries.
