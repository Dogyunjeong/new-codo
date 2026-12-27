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
2. Run parts 4 to 9. They own different files, so they can run at the same time.
3. Run part 10, which brings everything together and opens a draft pull request.
4. Check the app on a phone, then go live. Both lists are below.

Web sign-in works, so browser tests of every part can sign in.
`src/services/storage/keyValueStore.ts` picks the storage for each platform.

The full brief for each part is in `plans/mobile-rebuild/team-briefs.md`:

- [ ] Part 4: Home feed, step detail and comments
- [x] Part 5: New Step
- [ ] Part 6: Profiles, editing, follow lists and settings
- [ ] Part 7: My Journey, journey timeline and journey form
- [x] Part 8: Discover and search
- [x] Part 9: Login, signup and password reset
- [ ] Part 10: Bring everything together and check every screen

To continue, open a session in this repo and write, for example: "Read
plans/mobile-rebuild/handover.md, then run part 4."

### iOS and Android check (after part 10)

Never done so far: the bundles build, but nobody has opened the app on a device or simulator.

- [x] Camera and photo library usage texts are in `ios/mobileclient/Info.plist`. When you change
      them in `app.json`, change them there too: the `ios/` folder is tracked, so Expo does not
      copy them. Still try both on a phone.
- [ ] Run `pod install` and make a new iOS build. Make a new Android build too, because
      `expo-image-picker` is a new native package.
- [ ] Try email, Google and Apple sign-in, staying signed in after a restart, and photo upload.
- [ ] Upload a photo taken with location on, as a step photo and as an avatar, download it again and
      check that the location is gone. `src/services/photos/removePhotoMetadata.ts` redraws every
      photo before the upload. That was checked in a browser and with the iOS image functions in a
      simulator, not in the app on a phone.
- [ ] Try a screen reader and large text.

### Going live (needs the user's approval for each step)

- [ ] Indexes, then the backfill on live data, then the rules together with the new app.
      `data-layer.md` has the exact order under "Before a live deploy", and why it matters.
      The backfill script reaches only the emulator today, so a live version is still to be written.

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
| Web and iOS bundles | Both build. Android was not tried |
| Lint | 0 errors, 26 warnings |
| Mobile typecheck | 0 errors since part 9 was merged |
| Web browser tests | 3 of 3 pass: login in light and dark, and sign-in |

Not tested: the app on an iOS or Android device or simulator. iOS needs `pod install`
and a new build first.

## Known problems

- Sheets show a handle but do not close by swiping down yet, and they fade in instead of sliding
  up. `SPECS.md` asks for both (`BottomSheet.tsx`, part 10).
- Part 10 must check two things with the real screens, because the New Step tests used stand-ins:
  Relate on Home opens New Step with that step filled in, and New Journey in New Step opens the
  journey form and comes back with the new journey chosen.
- On a very busy Mac some Firestore and browser tests time out. Run those files again on their own
  before looking for a bug.
- The Terms and Privacy Policy addresses are still empty in `src/config/legalLinks.ts`. The owner
  has to provide them.
- Each screen team made its own `SkeletonBlock`. Share one (part 10).
- `formatRelativeTime` shows older dates as "Dec 10, 2026"; `SPECS.md` wants the full month (part 10).
- `ProfileService.getFollowing` reads the profile of every followed person. Discover needs only the
  ids, so an ids-only read would save many reads.
- `e2e_test/web/auth/helpers/signOutThroughUseAuth.ts` stands in for the Log Out button. Use the
  real button once settings is merged (part 10).
- All storage emulators on one Mac share a temp folder, so stopping one deletes the photos of the
  others. Start each with its own: `TMPDIR=<own folder> firebase emulators:start ...`.
- Home, My Journey and Profile still show their old, light content in dark mode until parts 4, 6
  and 7 replace them.
- When several test runs share one Mac, start `web:emulator` once first. Otherwise the run that
  started the server stops it for the others.
- Open fixes, limits of the security rules and the live deploy order are in `data-layer.md`.
