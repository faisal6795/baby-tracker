# Baby Tracker

A small web app for two parents who log a newborn's day on their own iPhones and always see the same, current picture: feeds with a left/right timer, bottles, pumping, sleep, diapers, vitamin D, medicine, growth, tummy time, baths and notes. It also has charts, appointments, the Indian (IAP) vaccine dates and reminders. It works offline and costs nothing to run.

## How it works
Next.js builds the app into plain files (`out/`), and Firebase Hosting serves them. There is no server of our own: each phone talks to Firestore directly, keeps a full copy, and syncs when it is online. React components are in `src/components`, the state in two Zustand stores in `src/store`, and all calculations in `src/lib`. `public/sw.js` keeps the app on the phone for offline use. A small Cloudflare Worker (`worker/`) looks every 5 minutes for reminders that are due and sends them.

## Set up your own copy
You need Node 26, a free Firebase project and, for reminders, a free Cloudflare account.
1. `npm install`
2. `cp .env.example .env` and fill it in. [docs/setup-firebase-cloudflare.md](docs/setup-firebase-cloudflare.md) shows where each value comes from, and how to publish.
3. `npm run dev`, then open <http://localhost:3000/?demo> for made-up entries without a database.

On `localhost` without `?demo`, the app uses your real database. `?space=test` keeps trials in a separate collection.

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Runs the app on this computer |
| `npm run build` | Checks the types, builds `out/` and writes the offline file list |
| `npm test` | Unit tests, in a second or so |
| `npm run e2e` | Every flow in real browsers, on made-up entries. Run `npm run build` first. Needs Chrome and `npx playwright install webkit` |
| `npm run compare` | Every screen, in light and dark, against the last commit: words, structure and pixels. `npm run compare -- <commit>` for another one |
| `npm run phones` | Two phones with a test database on this computer: login, sync, offline, refused saves. Needs Java 21 or newer (`JAVA_HOME`) |
| `npm run upgrade -- <commit>` | A phone with that version gets the new one and goes back: login and entries must survive. Same needs |
| `npm run rules` | Writes `firestore.rules` from `.env` |
| `npm run deploy` | Builds, runs the unit tests and the browser checks of the sleep switch, feed timer and vaccine form, and publishes the website, nothing else. Needs Chrome |

## What `.env` protects, and what it can't
- It keeps your project's details and user IDs out of Git. `test/private.test.js` fails if one of them, or a word from your own `private/words.txt` (names, birth dates), is in a file that Git would publish.
- It can't hide the Firebase web values. Every browser app sends them to the phone, so anyone who opens the app can read them. The login and the database rules protect the entries: only the user IDs in `FIREBASE_PARENT_UIDS` can read or write.
- The one real secret, the Worker's `SERVICE_ACCOUNT`, never belongs in a file here. It lives in Cloudflare's secret store.
