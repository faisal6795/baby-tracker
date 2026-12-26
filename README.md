# Baby Tracker

A free web app for logging a baby's day: feeds, sleep, diapers, medicine, growth, vaccines and appointments. It runs in any modern browser, on a phone, tablet or computer. Everyone you share the log with sees the same entries, updated live.

You host your own copy, so the data stays in your own database. The free plans of Firebase and Cloudflare are enough to run it.

**Set it up in three steps:** install the project, add your keys to `.env`, and publish. [Setup](#setup) explains each one.

## Screenshots

<p align="center">
  <img src="docs/images/1-home.png" width="32%" alt="Home in the light theme: a 24-hour clock of sleep and feeds, the Sleep and Awake switch, and buttons for feeds, diapers and vitamin D">
  <img src="docs/images/2-feeding-timer.png" width="32%" alt="The feeding timer in the dark theme, with separate clocks for left and right">
  <img src="docs/images/3-charts.png" width="32%" alt="Charts in the light theme: sleep for each day of the week, and the usual hours of sleep">
  <img src="docs/images/4-asleep.png" width="32%" alt="Home in the dark theme while the baby is asleep">
  <img src="docs/images/5-vaccines-and-visits.png" width="32%" alt="Health in the light theme: the next vaccines and appointments">
  <img src="docs/images/6-cluster-feeding.png" width="32%" alt="Charts in the dark theme: feeds that came close together, day by day">
</p>

The entries shown are made up.

## Features

### Liquid glass design
- The tab bar, switches, main buttons and messages look like real glass: they bend and blur what is behind them and catch the light at the edges.
- **You can play with it:** drag the glass drop along the tab bar or a switch, and it slides over to the next choice.
- It works in the light and dark themes. Made with [liquid-glass](https://github.com/bilalgursen/liquid-glass) (MIT license).

### Logging
- **Breastfeeding timer:** separate left and right timers. Pause, switch sides and finish. The app suggests which side to start on next.
- **Past feeds and bottles:** add a feed afterwards, or a bottle in ml.
- **Pumping:** amount in ml and, if you like, the minutes.
- **Sleep:** one switch for Sleep and Wake up. If you forgot to log the start, it asks for the time. It also checks sleeps that look too long.
- **Diapers:** wet, dirty or both, saved with one tap.
- **Vitamin D:** enter the dose once, then log it with one tap. The app asks before logging a second dose on the same day.
- **Medicine:** name and dose. It shows what was given last, when and by whom.
- **Growth:** weight in kg, length and head size in cm.
- **Tummy time, baths and notes.**
- Every entry shows who logged it. You can add a note, change the details or time, delete it, and undo.

### Home
- A 24-hour clock of sleep and feeds, with how long the baby has been asleep or awake.
- The time since the last feed, diaper and pumping, and whether vitamin D was given today.
- The next appointment or vaccines, and everything logged today.

### History
- All entries by day, with totals for sleep and feeds.
- Filters for each kind of entry.

### Charts
- A day, week or month at a time, as bars or lines, compared with the period before.
- Sleep at night and in naps, the usual hours of sleep and feeds, left and right balance, milk pumped and given, diapers, vitamin D and weight.
- **Cluster feeding:** every breast feed on a 24-hour line per day, with a band behind three or more that start within an hour and a half of each other, and the hours it usually happens. The rule is `CLUSTER` in [src/lib/stats.ts](src/lib/stats.ts).
- A table with every number.

### Health
- **Vaccines:** a schedule worked out from the date of birth. Mark visits as given, move dates and add notes. The included schedule is the Indian one (IAP 2025). See [Use it in another country](#use-it-in-another-country).
- **Appointments:** title, time, place and notes.
- **Growth:** the latest measurements and the change since the ones before.

### Reminders
- Vaccines: 3 days before and on the day, at 8 am.
- Appointments: 1 day and 2 hours before.
- Each device turns its own reminders on or off.

### Everywhere
- **Live sync** between all devices.
- **Works offline:** after the first login, the app opens without internet. New entries are sent when the connection is back.
- **Installable** from the browser's menu, so it opens like any other app.
- **Light and dark theme,** or the same as the device.
- Swipe between pages, and pull down to refresh.
- **Private:** only the accounts you choose can read or write the log.

One copy of the app is for one baby. The app is in English and uses metric units.

> This app is a logbook, not medical advice. Always follow your doctor's advice and vaccine card.

## Try it first

You need [Node.js](https://nodejs.org) 26 or newer. The demo needs no accounts or keys.

```bash
git clone https://github.com/faisal6795/baby-tracker.git
cd baby-tracker
npm install
npm run dev
```

Open <http://localhost:3000/?demo>. It shows made-up entries, and anything you add is gone after a reload.

## Setup

You need a free [Firebase](https://console.firebase.google.com) account. For reminders, you also need a free [Cloudflare](https://dash.cloudflare.com/sign-up) account. The names of buttons in their consoles may change a little over time.

### 1. Create the Firebase project
1. In the Firebase console, create a project. Its ID becomes part of your web address and can't be changed later, so don't use a private name.
2. **Login:** open **Authentication**, and turn on **Email/password** under **Sign-in method**.
3. **Accounts:** on the **Users** tab, add an account for each person who will use the app. Copy each **User UID**.
4. **No strangers:** under **Settings > User actions**, turn off account creation (sign-up).
5. **Database:** open **Firestore** and create a database in **production mode**, with the ID **(default)**. Choose a location near you. It can't be changed later.
6. **Web app:** in the project overview, add a **Web** app. Firebase then shows a `firebaseConfig` block with your keys.
7. **Notifications:** under **Project settings > Cloud Messaging > Web Push certificates**, generate a key pair.

### 2. Add your keys
```bash
cp .env.example .env
```

Fill in `.env`:

| Setting | Where it comes from |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apiKey` in `firebaseConfig` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `projectId` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | `appId` |
| `NEXT_PUBLIC_FIREBASE_VAPID_KEY` | The Web Push key pair |
| `FIREBASE_USER_UIDS` | The User UIDs, with a comma between them |
| `SERVICE_ACCOUNT` | Leave this empty. See step 5 |

### 3. Protect the database
```bash
npm run rules
```

This writes `firestore.rules` with your User UIDs. In Firestore, open the **Rules** tab, replace everything there with the text of that file, and click **Publish**. From then on, only those accounts can read or write the log.

### 4. Publish the app
Publishing runs a few checks in a browser first, so it needs Google Chrome on your computer.

```bash
npx firebase-tools@latest login
npm run deploy
```

Your app is now at `https://<your project ID>.web.app`. Open it, log in with one of the accounts, and enter the baby's name and date of birth. The other accounts only need to log in and enter their name.

To use it like an app, choose **Install** or **Add to Home Screen** in the browser's menu.

### 5. Turn on reminders (optional)
A small Cloudflare Worker checks every 5 minutes for reminders that are due.

1. Publish the Worker:
   ```bash
   cd worker
   npx wrangler@latest login
   npx wrangler@latest deploy
   ```
2. In Firebase, open **Project settings > Service accounts** and generate a new private key. This downloads a `.json` file.
3. Give that file to Cloudflare, with its real name in place of `<key file>`:
   ```bash
   npx wrangler@latest secret put SERVICE_ACCOUNT --name baby-log-reminders < ~/Downloads/<key file>.json
   ```
4. Delete the downloaded file. It gives full access to your data, so never share it or add it to the project.
5. On each device, open the app and go to **Settings > Reminders on this device > Turn on reminders**. A test notification arrives in about 5 minutes. On some devices this only works after you install the app from the browser's menu.

## Use it in another country

The vaccine schedule and reminder times are set for India. To change them:

- **Vaccine schedule:** edit the `VISITS` list in [src/lib/vaccines.ts](src/lib/vaccines.ts). `w` is the age in weeks, `m` the age in months, and `gap` the fewest days since the visit before. Keep the birth visit first, with the ID `birth`. Take the dates from your country's official schedule. The name of the chart is in [src/components/health/Schedule.tsx](src/components/health/Schedule.tsx).
- **Reminder time zone:** in [worker/reminders.js](worker/reminders.js), change `5.5` to your hours ahead of UTC, and `Asia/Kolkata` to your time zone. The hours are fixed, so where clocks change for summer, reminders are an hour off for part of the year.
- **Date style:** change `en-IN` in [src/lib/format.ts](src/lib/format.ts) and `worker/reminders.js`.

Do this before you start logging, and publish both the app and the Worker again afterwards. Some tests check the Indian dates, so `npm test` fails until you update them too. Publishing the app runs those tests.

## Keep your data safe
- `.env` stays on your computer. Git ignores it, together with `firestore.rules` and key files.
- The `NEXT_PUBLIC_` values are not secret: every browser that opens the app receives them. The login and the database rules protect your data, so don't skip step 3.
- The service account key is secret. It belongs only in Cloudflare.
- To be warned before a name or birth date gets into Git, write them in `private/words.txt`, one per line. Git ignores that folder, and `npm test` looks for the words.

## For developers

Built with Next.js, React, TypeScript, Zustand and Firebase. Next.js builds the app into plain files in `out/`, so there is no server to run.

| Folder | What is in it |
|---|---|
| `src/app` | The page, its styles and the app's name and icons |
| `src/components` | Everything on the screen |
| `src/store` | What is open, and the log. Only `log.ts` talks to the database |
| `src/lib` | Calculations: totals, charts, vaccine dates |
| `public/sw.js` | Offline use and notifications |
| `worker` | The reminders on Cloudflare |
| `test`, `e2e` | Unit tests and browser tests |

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app on this computer. Without `?demo` it uses your real database. `?space=test` keeps trials in a separate collection |
| `npm run build` | Checks the types and builds `out/` |
| `npm test` | Unit tests |
| `npm run e2e` | Browser tests on made-up entries. Run `npm run build` first. Needs Google Chrome and `npx playwright install webkit` |
| `npm run compare` | Compares every screen with the last commit |
| `npm run phones` | Two devices with a test database on this computer: login, sync and offline use. Needs Java 21 or newer |
| `npm run upgrade -- <commit>` | Checks that a device with an older version keeps its login and entries. Same needs |
| `npm run rules` | Writes `firestore.rules` from `.env` |
| `npm run deploy` | Builds, tests and publishes the app |

After a change in `worker/`, or to `vaccines.ts`, `records.ts` or `stats.ts` in `src/lib`, publish the Worker again too. It has its own copy of them.
