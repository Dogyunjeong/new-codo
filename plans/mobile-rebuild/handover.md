# Mobile rebuild: handover

Start here when you continue this work in a new session. Status on 2026-12-28.

Goal: every Phase 1 screen of the mobile app matches its mockup, uses real data and
passes its checks in a running app.

## Where things stand

Parts 1 to 9 of 10 are merged and pushed on `feat/integration`, including Delete Account. Nothing is
deployed. Appearance and Remove Photo are not built.

| Part | Result | Where |
| --- | --- | --- |
| 1. Mockups | Clickable mockups and specs for every screen | `frontend/mobile_client_designs/rebuild/` (start with `SPECS.md` and `index.html`) |
| 2. Data | Types, Firestore access, rules, test data, tests | `plans/mobile-rebuild/data-layer.md` |
| 3. App base | Theme, shared components, translations, routes, web preview | `frontend/mobile_client/` |

## What to do next

1. Finish the two open points under "Private steps" below. The five open line screens are built and merged:
   Next Step (`7f24fac`), Journey and My Journeys (`03fdb82`), Home and Step (`9df96ec`). Guide:
   `plans/mobile-rebuild/open-line.md`. So far they were checked with typecheck, lint, builds, unit tests and
   Firestore tests only. The user decided on 2026-12-28 that the full browser run waits for the new
   design, so it is due once those points are in.
2. Run the tests that are still owed, listed below.
3. Finish part 10 and open a draft pull request.
4. Check the app on a phone, then go live. Both lists are below.

### Tests still owed (run them when everything is built)

- [ ] The full browser suite (`e2e:web`), 242 tests when it last ran. The last run was stopped at commit `49e2af0`,
      after 220 tests: 214 passed and 6 failed. Nothing newer was tried in a browser. Since
      then the refactor `d6a1017` to `7c1331f` changed most screens, so every test is owed again.
- [ ] All of `e2e_test/web/journey`, because its shared helper changed. Five of the six failures were
      here (`journeyDetail.spec.ts` and `newJourney.spec.ts`). The cause was found and fixed in
      `90ff868`: saves now run in transactions, which no longer wait in line behind each other, and
      the tests held back the wrong requests. The fix has unit tests but has not run in a browser.
- [ ] The 11 tests of Delete Account, which have never run:
      `e2e_test/web/profile/deleteAccount.spec.ts` (6),
      `e2e_test/web/profile/deleteAccountGoogle.spec.ts` (2) and
      `e2e_test/web/profile/deleteAccountUnfinished.spec.ts` (3).
- [ ] An account switch between two browser tabs: start Delete Account in one tab, log in to another
      account in the second tab, then confirm in the first. Neither account's data may be deleted by
      mistake. No browser test covers this yet, only unit tests.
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
- [ ] `create/failedShare.spec.ts:16` "a failed share keeps everything, and Try Again saves it once".
      It expects one photo in storage after a failed try, but since `99e22a2` the photo of such a try
      is kept on purpose. Expect 2 photos and a failure, and adjust the test, or clean such photos up.
- [ ] `create/draft.spec.ts` and `create/draftSafety.spec.ts`, because loading a draft changed.
- [ ] The tests whose texts or stored steps changed for the open line: `feed/stepReactions.spec.ts`,
      `journey/journeyDetail.spec.ts`, `profile/profileViewSteps.spec.ts`, and every test that stores
      steps itself (they now have `happenedAt`). Restart the emulators with the new rules and indexes
      and run the seed again before any browser run.
- [ ] The specs changed with the new Next Step screen: `create/draft.spec.ts`, `failedShare.spec.ts`,
      `shareStep.spec.ts`, `inspiration.spec.ts` and `feed/newStep.spec.ts`.
- [ ] `journey/myJourneys.spec.ts` (adapted) and `journey/journeyPrivacy.spec.ts` (new).
- [ ] The specs in `e2e_test/web/feed`, changed with the new Home and Step.
- [ ] The phone tests: `e2e_test/detox/tests/02-feed/feed-navigation.test.js` and `helpers/testIds.js` still look for
      `storyBar` and `addStepButton`, which are gone.
- [ ] New browser tests for the open line: private steps, "When did it happen?", the related steps sheet.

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

Delete Account adds these, all before the release:

- [ ] Its rules and index go out in the order above. The new index is `comments` by `userId` across
      all posts; wait until it is built, because deleting an account searches with it.
- [ ] Google Play: give people a way to ask for deletion without the app, on a web page or by email,
      enter that address in the Play Console, and fill in the Data safety form.
- [ ] Apple: set the Services ID, the team ID and the key for Sign in with Apple in Firebase. Then
      delete an account on a real iPhone and check that Apple no longer lists the app. The emulators
      cannot do this. If it fails, the account is still deleted and the app asks the person to remove
      the app at account.apple.com.
- [ ] Privacy policy: say what is kept after a deletion. That is reports by and about the person, and
      the blocks that others placed on them. The app says this too (`i18n/locales/en/profile/deleteAccount.ts`).

Limits that only a server function (Cloud Function) could remove:

- The app deletes everything itself, so it has to stay open. A deletion that stops halfway waits
  until the person logs in again and finishes it.
- Quotes of the person in other people's private steps cannot be found. They stay stored, and the app
  hides them.
- Blocks that others placed on the person stay, because a rule that lets the blocked person delete
  them would let anybody get around a block.
- Other devices stay signed in for up to an hour. The rules only let them delete, not create.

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

## Check results on 2026-12-28

| Check | Result |
| --- | --- |
| Firestore rules and controllers | 298 of 298 pass. A failure with "Failed to get documents from server" next to "Received message larger than max" in the log is a fault of the emulator: run it again |
| Backfill | 9 of 9 pass |
| Web, iOS and Android bundles | All build |
| Lint | 0 errors, 0 warnings |
| Mobile unit tests | 189 of 189 pass |
| Mobile typecheck | 0 errors. If it complains about a route, start Expo once: the generated list is old |
| Web browser tests | Not finished, see "Tests still owed" |

Not tested: the app on an iOS or Android device or simulator. iOS needs `pod install`
and a new build first.

## Private steps: open points

Checked on 2026-12-28 by reading the code and with unit and Firestore tests, never in the running app.

- [ ] **A step shared from another phone becomes private again.** Sharing fails on phone A, which notes on the
      device that the step must become private. The author shares it from phone B. At its next start phone A
      follows its note without asking whether something newer happened. Nothing leaks, but the author's later
      choice is lost. Fix: every try to share stores its own id on the post and in the note, and phone A only
      undoes a post that still has the id of its own try. This changes the stored data, `firestore.rules` and
      `createStep`/`setStepPrivate`, so it belongs to the data layer.
- [ ] **"Couldn't make this step private" although it worked.** `makePostPrivate` first hides the step and then
      removes its words from public steps that quote it. When only the second part fails, the app shows the
      error, and the step shows as "Only you" after the reload. Choosing "Only you" again then saves nothing,
      so the words stay stored in the other person's public step. The app hides them, but someone who reads
      the database directly can see them. Fix, without a change to the stored data: a separate error for this
      case, which the app counts as saved, and a note on the device to keep trying, as after a failed share.
      Do it once Home and Step are merged, because they use the same `saveStepPrivate.ts`.
- [x] A late share could make a step public after its undo. Confirmed with a test on the emulator and fixed in
      `1baa53d`: making a step private now always changes the post, so the server refuses the late write.

Paths without a test:
- Starting the app or signing in with a note on the device (`useUndoUnfinishedStepSharing.ts`). The function it
  calls is tested, but not that `app/_layout.tsx` calls it at the right time.
- The first open point across two devices, and the second one in the app. Only the shared code has a test that the step stays
  private when removing the quotes fails.
- `journeyPrivacy.spec.ts` and `myJourneys.spec.ts` have not run in a browser.
- Losing the connection or closing the app while sharing, on a real phone.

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
- `formatRelativeTime` shows older dates as "Dec 10, 2026"; `SPECS.md` wants the full month (part 10).
- `ProfileService.getFollowing` reads the profile of every followed person. Discover needs only the
  ids, so an ids-only read would save many reads.
- `e2e_test/web/auth/helpers/signOutThroughUseAuth.ts` stands in for the Log Out button. Use the
  real button once settings is merged (part 10).
- All storage emulators on one Mac share a temp folder, so stopping one deletes the photos of the
  others. Start each with its own: `TMPDIR=<own folder> firebase emulators:start ...`.
- Try Again no longer saves a step twice (`99e22a2`, and `aba2077` for kept drafts): every try uses
  the same step id, and a later try updates the step that was already saved. Two limits, from
  reading the code: someone who discards the form after a lost answer still has the saved step, and
  after an unclear failure the uploaded photos stay in storage even if the step was never saved.
- Leftovers from the merge, all for part 10: the journey timeline has its own `StepMenu` and should
  use `components/feed/StepMenu` (with `isShareHidden` for private journeys); `OtherProfileMenu.tsx`
  needs the full-size View while `isChangingPanel` is true, or a fast double click reaches the
  profile behind.
- After an unblock, a step screen that stayed open hides that person's comments until it is opened
  again (`useStepComments.ts`).
- `Toast` has no action button, so toasts offer no "Try Again" as `SPECS.md` asks.
- When several test runs share one Mac, start `web:emulator` once first. Otherwise the run that
  started the server stops it for the others.
- After a step was made private, screens that are already open keep showing it as a quote in other steps until
  they load again. Counts of related people and comments can also be off until then.
- Open fixes, limits of the security rules and the live deploy order are in `data-layer.md`.
