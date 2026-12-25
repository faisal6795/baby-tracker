# Move to Next.js: design

Status: approved 25 Dec 2026. This file goes into a public repo, so it holds no names, dates of birth, user IDs or addresses.

## Why
The app works, but it is one 850-line script that builds HTML as text. It should become a normal Next.js codebase with React components, typed code, a state package, settings from `.env` and a public repo. The two parents must notice nothing.

## Goals
- Next.js App Router, TypeScript, React components, server and client components kept apart, Zustand for state.
- Firebase and Cloudflare settings come from `.env`. `.env.example` lists every key with an empty value.
- Public GitHub repo with a fresh history and nothing private in it.
- Unit tests and end-to-end tests for every flow.

## Must not change
- Screens, words, colours, animations, gestures, offline use, instant sync, reminders.
- The database, its rules, the login accounts and the reminder worker that is running now. None of them is published again.
- The web address. A move would cost both phones their login, reminders and unsent entries.

## Not included
New features, design changes, a server, CI, other languages, more babies.

## Approaches
1. **Static export on Firebase Hosting (chosen).** `output: 'export'` turns the app into plain files at build time. Same address, free. Server components run during the build. Server actions can't run there, and none are needed: entries must be saved straight from the phone, or offline use and instant sync break.
2. Vercel with a server. Server actions possible, but the address changes.
3. Old script inside a Next.js page. Quick, but not the React codebase that was asked for.

## What keeps phones working
- Same origin, default Firebase app name, same API key, project ID and app ID: the login and the offline copy are stored under these.
- `firebase` pinned to exactly 13.5.1, today's version, so going back to the old app stays possible.
- Same `log` collection, record shape, merge rule and `updatedAt` rule.
- Same browser storage keys and formats: `theme`, `chart`, `sky`, `cheer`, `phone`, `mark:log:<uid>`. Not wrapped by Zustand's `persist`.
- Same `/sw.js`, manifest, icon addresses and push key. The list of files to keep offline is made from the finished build, so it can't name a file that isn't there. One missing file would leave phones on the old version.

## Structure
```
src/app/         layout.tsx, page.tsx, manifest.ts, globals.css (today's style.css, unchanged)
src/components/  shell/  home/  history/  charts/  health/  sheets/  glass/  ui/
src/store/       log.ts (entries and sync)   ui.ts (tab, filters, open sheet, message)   actions.ts (what the buttons do)
src/lib/         stats, entries, records, vaccines, periods, cheer, format, motion, config, sample
public/          sw.js, icons
worker/          the reminder worker (reads its project ID from its own key file)
test/            unit tests            e2e/   Playwright, screen comparison, two phones, upgrade
tools/           finishes sw.js after a build, writes the database rules from .env
```
- **One route, `/`.** Tabs stay state, because the next page is visible beside the current one during a swipe.
- **Server components:** layout, page, loading screen, static shell. **Client components:** everything that depends on time, taps, browser storage or entries.
- **Zustand, two stores.** `log` is the only place that talks to Firebase. `ui` holds what is open. The connection starts once, outside React.
- **Glass:** the kit is written in React, so its own components are used directly, with their licence. The 162 KB bundle and Preact go away.
- **Tests keep `node --test`,** which runs TypeScript as it is. No second test tool.

## React traps to avoid
- Pull to refresh and the locked page behind a sheet need native touch listeners that may cancel scrolling. React's can't.
- Form fields stay uncontrolled and belong to one opened form. Sync from the other phone must never wipe what is being typed.
- The permission question for notifications must be the first call in the tap.
- The page is built without knowing the time, theme or sleep state, so those are filled in on the phone only.

## Every flow, and where it goes
| Today | Component | Test |
|---|---|---|
| Loading, login, setup, name, denied, offline screens | `shell/GateScreen`, `shell/LoadingScreen` | `npm run phones` |
| Sleep / Wake up, forgotten sleep, over 16 h, two running sleeps, Undo | `home/Sky`, `ui/Segmented` | unit, e2e |
| Feed timer: start, switch, pause, finish, over 120 min, idle over 1 h, Undo, finished by the other phone | `sheets/FeedSheet` | unit, e2e |
| Past feed, bottle, feed without details | `sheets/EntrySheet` | unit, e2e |
| Diaper, vitamin D (first dose, one tap, second dose asks) | `sheets/DiaperSheet`, `VitaminSheet` | e2e |
| Pump, medicine, growth, tummy time, bath, note | `sheets/EntrySheet` | unit, e2e |
| Edit, delete, restore, add note, unsaved text warning | `sheets/EntrySheet`, `shell/Toast` | e2e |
| Petals, last 24 hours, age, next up, today's list, "no connection" line | `home/*` | unit, e2e |
| History filters, More filters, Show more data, kept scroll place | `history/*` | e2e |
| Day, week, month, earlier and later, bars or lines, tap a day, all numbers | `charts/*` | unit, e2e |
| Vaccines, moved dates, mark as given, all visits | `health/*`, `sheets/VisitSheet` | unit, e2e |
| Appointments: add, edit, delete, restore | `sheets/AppointmentSheet` | e2e |
| Settings: dose, baby details, theme, reminders, log out | `sheets/SettingsSheet` | e2e; real notifications by hand |
| Tab tap, swipe, dragged pill, lost finger, pull to refresh, still background | `shell/useSwipe`, `ui/usePill`, `shell/PullToRefresh`, `shell/SheetFrame` | e2e |
| Kind words on every 3rd opening and refresh | `shell/Cheer` | unit, e2e |
| Live clocks, minute refresh, midnight, coming back to the app | `shell/App` | e2e with a set clock |
| Offline opening, new version | `public/sw.js` | `npm run phones`, `npm run upgrade` |
| Notifications arriving | `public/sw.js` | unit; real ones by hand |

## Proof that nothing changed
1. The end-to-end flows are written against today's app first. The same tests must then pass on the new one.
2. Screenshots of every screen and sheet, old and new, light and dark, with a stopped clock, compared pixel by pixel.
3. The 63 current tests keep their checks. Only imports, stand-ins and private values change.
4. Two phones against a test database on the Mac: login, sync, offline entries, refused saves.
5. **The upgrade test:** the old app is logged in and holds an unsent entry, then the new build replaces it at the same address. Login, entries and the unsent one must survive. Then back to the old app, the same way.
6. Real entries are never read or written by a test.

## Keys and private data
- `.env` (never in Git): the six Firebase web values, the push key, the two user IDs for the database rules.
- Firebase web values can't be hidden: every browser app has to send them to the phone. `.env` keeps them out of the repo. Login and the database rules protect the data.
- The Cloudflare worker has one real secret, `SERVICE_ACCOUNT`. It stays in Cloudflare's secret store and is only listed, empty, in `.env.example`. Copying it to the Mac would only add a place to lose it.
- `firestore.rules` is written from `.env` and ignored by Git; it must come out identical to today's. The repo gets `firestore.rules.example`.
- Private words are taken out of docs, sample entries and tests. A test reads the private values from `.env` and fails if one is in a tracked file; names and birth dates are also not allowed in the published files.
- The private file in `app/data/` moves to an ignored `private/` folder; `screenshots/` stays where it is and is ignored. Nothing is deleted.

## Git
- Work happens on the branch `nextjs`; `main` stays the live version until the switch.
- At the end the old `.git`, with all commits, moves to a folder beside the project. A new `.git` starts here, so old commits can't be pushed by mistake. The new history has one commit per feature, and every single commit is checked for private values, not just the last one.
- Commit name, GitHub's no-reply email and login are set for this folder only. The Mac's other GitHub account stays the default everywhere else.

## Order
1. End-to-end tests and screenshots of today's app. 2. Next.js, stores and logic. 3. Screens, then sheets, then gestures. 4. Offline, reminders and upgrade tests. 5. Private data check, new Git, GitHub. 6. A trial address for the iPhones. 7. The switch, after a separate yes.
