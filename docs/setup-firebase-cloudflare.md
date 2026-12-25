# Setting up Firebase and Cloudflare

About the accounts:
- Use a **personal** email for both, not a work one.
- Both are free. If either asks for a card, stop there: nothing in this plan needs one.
- Button names were checked against the official docs on 23 Dec 2026. If a screen looks slightly different, follow the closest match.

## What each feature does

| Feature | What it does for the app | Set up in |
|---|---|---|
| Firebase Authentication | Login for the two parents | Part 1 |
| Cloud Firestore | Stores entries and syncs both phones | Part 1 |
| Firebase Cloud Messaging | Delivers notifications to the iPhones | Part 1 |
| Firebase Hosting | Puts the app on a free https address | Part 4 |
| Cloudflare Worker | Small program that decides which reminders are due | Parts 2 and 4 |
| Cloudflare Cron Trigger | Runs that program every few minutes | Part 4 |

## Part 1: Firebase (login, database, notifications)

### 1. Create the project
1. Go to <https://console.firebase.google.com> and sign in with your personal Google account.
2. Click the button to create a new project.
3. Name it something neutral, such as `family-log`. The project ID becomes part of the web address and can't be changed later, so leave the baby's name out of it.
4. Turn **Gemini** and **Google Analytics** off if you're asked. The app doesn't need them.
5. Click **Create project**.

### 2. Turn on login
1. In the left menu, open **Security > Authentication**. Click **Get started** if you see it.
2. On the **Sign-in method** tab, choose **Email/password**, enable it and click **Save**. Leave "Email link" off.
3. On the **Users** tab, click **Add user**. Add both parents, each with a strong password. Save the passwords in a password manager.
4. Copy the **User UID** shown next to each person. Put both in `.env` as `FIREBASE_PARENT_UIDS`, with a comma between them.
5. On the **Settings** tab, open **User actions** and turn off account creation (sign-up), then save. If it asks you to upgrade, skip it: the rules in step 4 still keep everyone else out.

### 3. Create the database
1. Open **Databases & Storage > Firestore** and click **Create database** (or **Add database**).
2. If asked for an edition, choose **Standard**.
3. If asked for a database ID, keep **(default)**.
4. For the location, choose **asia-south1 (Mumbai)**. This can't be changed later.
5. Choose **production mode**, then **Create**.

### 4. Lock the data to the two parents
1. In Terminal, run `npm run rules`. It writes `firestore.rules` from `firestore.rules.example` and the two user IDs in `.env`.
2. In Firestore, open the **Rules** tab and replace everything with the text of `firestore.rules`.
3. Click **Publish**.

### 5. Register the web app
1. Go to the project overview and click the **Web** icon (`</>`). If you don't see it, click **Add app** first.
2. Give it any nickname. Leave "Firebase Hosting" unticked, then click **Register app**.
3. It shows a `firebaseConfig` block. Copy its values into `.env` (`apiKey` is `NEXT_PUBLIC_FIREBASE_API_KEY`, and so on). You can find it again under **Project settings > General > Your apps**.

### 6. Prepare notifications
1. Open **Settings > General**, then the **Cloud Messaging** tab.
2. Under **Web configuration > Web Push certificates**, click **Generate key pair**.
3. Copy the long key it shows into `.env` as `NEXT_PUBLIC_FIREBASE_VAPID_KEY`.

## Part 2: Cloudflare (sends the reminders on time)

1. Go to <https://dash.cloudflare.com/sign-up> and enter your personal email and a password.
2. Open the email Cloudflare sends and confirm your address.
3. Skip any offer to add a website or domain. You don't need one.
4. In the left menu, open **Workers & Pages**. If it asks you to choose a subdomain, pick something neutral.
5. If it asks for a plan, choose **Free**.

That's all for now. Don't click **Create**: Part 4 makes the Worker and its schedule.

The docs don't say whether sign-up asks for a card. If it does, stop: reminders can run from GitHub's free scheduler instead, though they may arrive late.

## Part 3: Check `.env`

Every line of `.env` should have a value now, except `SERVICE_ACCOUNT`, which stays empty.
- The Firebase web values and the Web Push key aren't secret: the app sends them to every browser. The rules in Part 1, step 4 are what protect your data.
- Never put these in a file here, a chat or an email: passwords, a Firebase "service account" key, or a Cloudflare API token.

To be warned before a name or birth date gets into Git, write them in `private/words.txt`, one per line. Git ignores that folder, and `npm test` looks for the words.

## Part 4: Go online

**Firebase Hosting (the website)**
1. Run `npx firebase-tools@latest login` once and sign in with the same Google account.
2. Run `npm run deploy`. It builds the app, runs the tests and publishes only the website, to the project named in `.env`. If anything fails, nothing is published.
3. The address is `https://<your project ID>.web.app`, with no domain to buy.

**Cloudflare Worker and Cron Trigger (the reminders)**
1. In the `worker` folder, run `npx wrangler@latest login` once and approve it in the browser.
2. Run `npx wrangler@latest deploy` there. The Worker runs every 5 minutes and has no web address. There's nothing to click in the dashboard.
3. To check it later, open **Workers & Pages**, pick **baby-log-reminders**, then **Settings**. The schedule is shown in UTC, which is 5 hours 30 minutes behind India.
4. Reminder times are worked out for India. For another country, change `IST` and the time zone in `worker/reminders.js`.

**The key that lets Cloudflare send notifications**

This key gives full access to your data. Never paste it into a chat or send it to anyone.
1. In Firebase, open **Settings > Service accounts** and click **Generate new private key**. A `.json` file lands in Downloads.
2. In Terminal, run this with the name of that file. It stores the key inside Cloudflare, where nobody can read it back. The Worker also reads the project ID from it:

   `npx wrangler@latest secret put SERVICE_ACCOUNT --name baby-log-reminders < ~/Downloads/<key file>.json`

3. Delete the file from Downloads and empty the Trash.

**Later changes**
- After a change to the app, run `npm run deploy`. A phone fetches it in the background and shows it the next time the app is opened, or at once after pulling down.
- After a change to `vaccines.ts`, `records.ts` or `stats.ts` in `src/lib`, or in `worker/`, publish the Worker too: it carries its own copy.

## Part 5: On each iPhone

This works once the app is on its web address. Notifications need iOS 16.4 or newer.
1. Open the address in **Safari**.
2. Tap **Share**, then **Add to Home Screen**.
3. Open the app from the new icon, not from Safari, and log in.
4. In the app, open **Settings > Reminders on this phone > Turn on reminders** and tap **Allow**. A test notification arrives in about 5 minutes.
