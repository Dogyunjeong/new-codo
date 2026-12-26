# Mobile rebuild: handover

Start here when you continue this work in a new session. Status on 2026-12-27.

Goal: every Phase 1 screen of the mobile app matches its mockup, uses real data and
passes its checks in a running app.

## Where things stand

Parts 1 to 3 of 10 are committed on `feat/integration`. They are local commits: nothing
is pushed and nothing is deployed.

| Part | Result | Where |
| --- | --- | --- |
| 1. Mockups | Clickable mockups and specs for every screen | `frontend/mobile_client_designs/rebuild/` (start with `SPECS.md` and `index.html`) |
| 2. Data | Types, Firestore access, rules, test data, tests | `plans/mobile-rebuild/data-layer.md` |
| 3. App base | Theme, shared components, translations, routes, web preview | `frontend/mobile_client/` |

These routes are still placeholders: settings, edit-profile, search, journey-form,
follow-list, user, journey and step.

## What to do next

1. Push `feat/integration` if the next teams work in the cloud. They only see what is on GitHub.
2. Fix web sign-in first (part 9), because the browser tests of every other part need to sign in.
   `src/services/storage/SecureStorage.ts` uses `expo-secure-store`, which has no web version.
   Give web its own storage in one place and say why.
3. Run parts 4 to 9. They own different files, so they can run at the same time.
4. Run part 10, which brings everything together and opens a draft pull request.

The full brief for each part is in `plans/mobile-rebuild/team-briefs.md`:

- [ ] Part 4: Home feed, step detail and comments
- [ ] Part 5: New Step
- [ ] Part 6: Profiles, editing, follow lists and settings
- [ ] Part 7: My Journey, journey timeline and journey form
- [ ] Part 8: Discover and search
- [ ] Part 9: Login, signup and password reset
- [ ] Part 10: Bring everything together and check every screen

To continue, open a session in this repo and write, for example: "Read
plans/mobile-rebuild/handover.md, fix web sign-in, then run part 4."

## Decisions already made

- Mobile only. `frontend/wjl-client` does not exist in this repo.
- Keep Firestore and leave `backend/` alone.
- No notifications, messages or video for now, and no buttons for them.
- The app name is HeroJourney, kept in one place.
- Work only on the emulators, with project id `demo-ziririt`. Never deploy or touch live
  Firebase without the user's approval.

## How to run it

From the repo root, in separate terminals:

```bash
firebase emulators:start --project demo-ziririt --only auth,firestore,storage
node scripts/firestore/seed.mjs            # after every emulator start: data is not kept
yarn workspace mobile_client web:emulator  # http://localhost:8090
```

Sign in as `jamie@example.com` with `password123`.

Checks:

```bash
yarn workspace mobile_client typecheck
yarn workspace mobile_client lint
yarn workspace mobile_client e2e:web
cd test/api-tests && yarn test:firestore
```

## Check results on 2026-12-27

| Check | Result |
| --- | --- |
| Firestore rules and controllers | 71 of 71 pass |
| Backfill | 6 of 6 pass |
| Web and iOS bundles | Both build |
| Lint | 0 errors, 26 warnings |
| Mobile typecheck | 18 errors, all in `AuthService.ts` and `services/auth/` (part 9) |
| Web browser tests | 2 pass. `signIn.spec.ts` fails because of `SecureStorage.ts` |

Not tested: the app on an iOS or Android device or simulator. iOS needs `pod install`
and a new build first.

## Known problems

- A first sign-in can log a Firestore 409 error, because `AuthService.ts` and
  `AuthContext.tsx` both call `ensureUser` (reported by the app base team; part 9).
- Open fixes, limits of the security rules and the live deploy order are in `data-layer.md`.
