# Rules for AI agents

Read [README.md](README.md) first: it explains how the app is built, every command, and what `.env` protects.

## Never
- **Publish** (`npm run deploy`, a preview address, database rules, the Worker) without the owner's yes for that one publish.
- **Commit anything private.** This repository is public: no names, birth dates, user IDs, project IDs, web addresses or emails, in files or commit messages. Never add `private/`, `screenshots/`, `.env` or a key file.
- **Touch the real log.** `localhost` without `?demo` is the family's real database. Test with `?demo`, `?space=test` or `npm run phones`.
- **Ask for, open or print** passwords, keys, tokens or the Worker's service account.
- **Add a service that costs money** or needs a payment card.
- **Change colours,** light or dark, unless asked. Import and CSV export were removed on purpose.

## While working
- Two or more agents: one Git worktree each, and a port each (`npm run dev -- -p 3001`, `E2E_PORT=4311 npm run e2e`).
- Every phone keeps its own copy and may be offline or on an older version. Entries saved by any version must still open; `src/lib/records.ts` reads them.
- Only `src/store/log.ts` talks to the database. A question for recent changes leaves out entries still waiting to be sent, so never use it to tell what is unsent.
- `npm run e2e` tests `out/`: run `npm run build` first, or you are testing the previous build.

## Before you say it is done
1. `npm run build`, `npm test` and `npm run e2e` pass.
2. Changed `src/store/log.ts` or `public/sw.js`: `npm run phones` and `npm run upgrade -- <the published commit>` too.
3. Changed how something looks: `npm run compare`, and look at every screen it reports.
4. Say what you did not check. Real iPhones and real notifications can only be checked by the owner.
