# Mobile rebuild: handover

Start here when you continue this work in a new session. Status on 2026-12-27.

Goal: every Phase 1 screen of the mobile app matches its mockup, uses real data and
passes its checks in a running app.

## Where things stand

Parts 1 to 9 of 10 are merged and pushed on `feat/integration`. Nothing is deployed. Still being
built: Delete Account (part 6). Appearance and Remove Photo are not built.

| Part | Result | Where |
| --- | --- | --- |
| 1. Mockups | Clickable mockups and specs for every screen | `frontend/mobile_client_designs/rebuild/` (start with `SPECS.md` and `index.html`) |
| 2. Data | Types, Firestore access, rules, test data, tests | `plans/mobile-rebuild/data-layer.md` |
| 3. App base | Theme, shared components, translations, routes, web preview | `frontend/mobile_client/` |

## What to do next

1. Merge Delete Account when it is ready. Until everything is built, check merges with typecheck,
   lint, builds and quick unit tests only. The user decided this: write unit tests now, keep
   browser tests few, and run everything at the end.
2. Run the tests that are still owed, listed below.
3. Finish part 10 and open a draft pull request.
4. Check the app on a phone, then go live. Both lists are below.

### Tests still owed (run them when everything is built)

- [ ] The full browser suite (`e2e:web`), 242 tests. The last run was stopped at commit `49e2af0`,
      after 220 tests: 214 passed and 6 failed. Nothing newer was tried in a browser.
- [ ] Five of those failures are in Journeys and have no known cause yet. All are about a lost
      connection or a refused save, and the screens were built before the data layer's offline
      changes, so they may be real:
      `journeyDetail.spec.ts` "a step that can't be saved goes back" and "a delete that gets stuck
      closes its question"; `newJourney.spec.ts` "a failed save keeps what was typed" and "a
      discarded journey does not stay" (1 and 2 saves).
- [ ] `editProfile.spec.ts` "a chosen photo ... is stored without hidden data". The old version
      failed because it expected the unchanged file. The new version has not been run.
- [ ] `editProfileUsernameTests.ts` "someone without a name does not get their username stored as
      their name". Never passed yet: it was not run since the fix.
- [ ] `create/failedShare.spec.ts:54` "while sharing, everything is locked". It failed 5 of 6 repeats
      on the Home branch and passed once on `feat/integration` (`49e2af0`). This is probably the test
      and not the app: it ends while the app is still trying to save, its cleanup (`person` in
      `newStepTest.ts`) deletes the journey, and the next try logs "Journey not found", which the test
      does not expect. A stopped run left exactly that error. Let the test wait for the share error
      before it ends, then repeat it.
- [ ] The full Firestore suite. It last passed (166 tests) before the profile name fix; after that
      fix only part of it ran.

Web sign-in works, so browser tests of every part can sign in.
`src/services/storage/keyValueStore.ts` picks the storage for each platform.

The full brief for each part is in `plans/mobile-rebuild/team-briefs.md`:

- [x] Part 4: Home feed, step detail and comments
- [x] Part 5: New Step
- [x] Part 6: Profiles, editing, follow lists and settings
- [x] Part 7: My Journey, journey timeline and journey form
- [x] Part 8: Discover and search
- [x] Part 9: Login, signup and password reset
- [ ] Part 10: Bring everything together and check every screen

To continue, open a session in this repo and write, for example: "Read
plans/mobile-rebuild/handover.md, then run the owed tests and part 10."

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
cd frontend/mobile_client && npx vitest run src   # unit tests
yarn workspace mobile_client e2e:web
cd test/api-tests && yarn test:firestore
```

## Check results on 2026-12-27

| Check | Result |
| --- | --- |
| Firestore rules and controllers | 166 of 166 passed before the profile name fix |
| Backfill | 9 of 9 pass |
| Web, iOS and Android bundles | All build |
| Lint | 0 errors, 8 warnings |
| Mobile unit tests | 13 of 13 pass |
| Mobile typecheck | 0 errors. If it complains about a route, start Expo once: the generated list is old |
| Web browser tests | Not finished, see "Tests still owed" |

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
- **Try Again can save a step twice (open bug).** If a step was saved but the answer never arrives,
  sharing reports a failure. `saveNewPost` in `FirestorePostController.mts` picks a new id on every
  call, so Try Again saves a second step and counts it. Seen on the emulator with a simulated lost
  answer: 2 steps stored. The tries inside one share are safe, because they keep the same id.
  From reading the code: `PostService.createStep` also deletes the photos after such a failure, so
  the step that was saved loses its photos.
  To fix: choose the step id in the form and keep it for Try Again; before deleting photos, make
  sure the step was not saved; decide what happens when the text was changed in between, because
  the save then returns the step as it was first stored. Cover it with a unit test and one in
  `lostConnection.test.mts`.
- Leftovers from the merge, all for part 10: the journey timeline has its own `StepMenu` and should
  use `components/feed/StepMenu` (with `isShareHidden` for private journeys); `OtherProfileMenu.tsx`
  needs the full-size View while `isChangingPanel` is true, or a fast double click reaches the
  profile behind; `hooks/feed/shareText.ts` and `hooks/profile/shareText.ts` are near duplicates;
  `components/profile/JourneyCard.tsx` can go if nothing imports it.
- After an unblock, a step screen that stayed open hides that person's comments until it is opened
  again (`useStepComments.ts`).
- `Toast` has no action button, so toasts offer no "Try Again" as `SPECS.md` asks.
- When several test runs share one Mac, start `web:emulator` once first. Otherwise the run that
  started the server stops it for the others.
- Open fixes, limits of the security rules and the live deploy order are in `data-layer.md`.
