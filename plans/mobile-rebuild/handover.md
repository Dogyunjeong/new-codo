# Mobile rebuild: handover

Start here when you continue this work in a new session. Status on 2026-12-30.

Goal: every Phase 1 screen of the mobile app matches its design, uses real data and
passes its checks in a running app.

The design: post cards, after the pictures in `frontend/mobile_client_designs/` (`Home.png`, `Profile.png`,
`Add New Step.png`). Journey, My Journeys and Step have no picture and follow the card side of
`line-or-cards/index.html` there. All other screens follow `rebuild/`. The "open line" design is dropped (`open-line.md`).

## Where things stand

Parts 1 to 9 of 10 are merged and pushed on `feat/integration`, including Delete Account. Nothing is
deployed. Appearance and Remove Photo are not built.

The server and SDK that let Woojoolearn learners share in Ziririt are merged too, and not live either. Start with
`backend/ziririt-partner-service/README.md` (it has the steps for going live) and `packages/ziririt-sdk/README.md`. Sharing
photos through the SDK is not built. The screens for it belong in the Woojoolearn app, not in this repo.

Communities and partner apps are two levels above the journeys, built on 2027-01-02 and not live either:

- **Communities** are a fixed list, `COMMUNITY_IDS` in `packages/shared-types/src/communities`: "Language learning" and
  "Game". Discover shows them under "All", each with its own page (`app/community/[communityId].tsx`) with its apps and
  its newest public steps. People choose one community for a journey, or none, in the journey form. The category stays
  a separate choice.
- **Partner apps** are in `PARTNER_APPS` beside it: Woojoolearn, in "Language learning". Its page
  (`app/partner-app/[source].tsx`) shows only the steps shared from the app and filters them by language. "from
  Woojoolearn" on the step page opens it.
- To add one, extend those lists, then add its texts to `i18n/locales/en/community.ts` or `partnerApp.ts`. The type
  check names what is missing, except a language: without a text its code is shown. The rules and the partner service
  have to know a new one too.
- Left out for now: groups, following an app, a language filter on the community page (steps written in Ziririt don't
  store a language), and filters by level or challenge. The app shows a letter until there is an icon.

Branches: all work is on `feat/integration`, so start new work from there. `develop` is the default branch. On
2027-01-02 it was at the same commit as `feat/integration`, so it is no longer behind.

| Part | Result | Where |
| --- | --- | --- |
| 1. Mockups | Clickable mockups and specs for every screen | `frontend/mobile_client_designs/rebuild/` (start with `SPECS.md` and `index.html`) |
| 2. Data | Types, Firestore access, rules, test data, tests | `plans/mobile-rebuild/data-layer.md` |
| 3. App base | Theme, shared components, translations, routes, web preview | `frontend/mobile_client/` |

## What to do next

1. Run the tests that are still owed, listed below.
2. Finish part 10 and open a draft pull request.
3. Check the app on a real phone (the simulators are done, see "Phone check"), then go live. Both lists are below.

### Tests still owed

Still owed:

- [ ] 13 browser tests with the Google popup (`googleSignIn`, `chooseUsername`, `deleteAccountGoogle`). On 2027-01-02 the
      other 243 of the 262 passed in a cloud container, with the post cards and the communities; 6 only make screenshots.
      These 13 need `apis.google.com`, which the container blocks, and `EXPO_PUBLIC_ENABLE_GOOGLE_LOGIN=true`.
- [ ] The phone tests in `e2e_test/detox`: cut down on 2026-12-30 to what the app still has, but not run. No phone test
      has run since the rebuild. They are for iOS only, because `android/` was never set up for Detox.
- [ ] An account switch between two browser tabs: start Delete Account in one tab, log in to another
      account in the second tab, then confirm in the first. Neither account's data may be deleted by
      mistake. No browser test covers this yet, only unit tests.
- [ ] New browser tests: "When did it happen?", the related steps sheet, sharing a new step only for yourself, and
      opening a private step to everyone. Making a shared step private is covered (`journeyPrivacy.spec.ts`).
- [ ] Web only: the browser's back button in Edit Profile and the journey form with unsaved changes. It probably leaves
      without asking, because `useUnsavedChangesGuard.ts` uses the hook that did not work for Delete Account
      (see `browserBackBlocking.ts`). Not tried.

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

Done in the simulators, see "Phone check". Still to do on a real phone:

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
| Firestore rules and controllers | 591 of 591 pass. A failure with "Failed to get documents from server" next to "Received message larger than max" in the log is a fault of the emulator: run it again |
| Backfill and seed scripts | All pass |
| Web, iOS and Android bundles | All build |
| Lint and mobile typecheck | 0 errors. `yarn workspace mobile_client typecheck` first renews the generated list of routes; `tsc` alone can complain about a route when that list is old |
| Mobile unit tests | 644 of 644 pass |
| Web browser tests | All 251 pass at least once on this code. In the last full run 247 passed; the other 4 (`blockedPeople`, `connectionErrors` twice, `profileViewOwn`) failed because of the tests, were fixed and then passed repeatedly. 6 screenshot tests only run with `E2E_SCREENSHOT_FOLDER` |

## Phone check on 2026-12-30

The redesigned app (reference pictures, and cards for Journey, My Journeys and Step) was built again and tried by hand in the
iPhone 18 Pro simulator (iOS 27.2) and an Android 16 emulator, against the local Firebase emulators. Every screen of the
design works on both, light, dark and with the largest text. The first check was on 2026-12-28, with the dropped line design.

`react-native-svg` is gone. After pulling this, run `yarn install` and `pod install`, and make a new build.

What the iOS build needs since Xcode 27, all in `frontend/mobile_client/ios`:

- `Podfile` raises pods that ask for a too old iOS version, and compiles `fmt` as C++17.
- `SceneDelegate.swift`: apps built for iOS 27 crash at launch without one. Expo 53 does not bring it, so
  `expo prebuild` would remove it. Look at this again when Expo is updated.
- Build for the simulator with a signature (Xcode's default). Without one the keychain fails, and nobody can log in.

On Android, photos of the local storage emulator only show after `adb reverse tcp:9199 tcp:9199`.

Keep to these when you add a screen:

- A list with pull to refresh gets `renderScrollComponent={renderPullToRefreshScroll}`. Without it Android can ignore all taps
  on the list after two quick pulls.
- Build styles with `useThemedStyles`: it limits text to twice its size (`constants/textGrowth.ts`; less in bars). Use
  `ShortenedText` instead of `numberOfLines`, and `minHeight` instead of `height` around text.

The small faults of this check are fixed and seen working on both phones: the keyboard over Log In, a category at the
edge of Home, two ways to tell the age of a step, quotes that ended inside a word, and on Android the text size and the
status icons when they change while the app is open.

- Changes to the phone's text size need all text styles to go through `useThemedStyles`, and `MainActivity.kt` to pass
  the new size on. A new entry in `configChanges` needs a look at `onConfigurationChanged` there.
- The app icon is a simple mark of our own, until there is final art. Replace `assets/app-icon/mark.svg`, then run
  `node scripts/makeAppIcons.mjs` in `frontend/mobile_client`, and make new builds.
- Quotes are stored with the step that has them. The ones saved before 2026-12-30 keep their old ending.

Not tried: a real phone, the camera, VoiceOver and TalkBack, Google and Apple login, Edit Profile and Sign Up on the phones, a
release build, and opening a link while the app is closed (the development build catches it first).

## Private steps: failed saves

Checked with unit and Firestore tests, and in both simulators. All three points found on 2026-12-28 are fixed:

- [x] A late share could make a step public after its undo (`1baa53d`): making a step private now always
      changes the post, so the server refuses the late write.
- [x] A step shared from another phone became private again when the first phone started (`07b394d`): every
      try to share has its own id, on the post and in the note on the device (`sharingsToUndo.ts`), and an undo
      only takes back its own try.
- [x] "Couldn't make this step private" although it worked, when only its quotes could not be removed. The app now
      counts it as saved and keeps trying to remove the quotes, also after a restart (`saveStepPrivate.ts`).

Paths without a test:
- Starting the app or signing in with a note on the device (`useUndoUnfinishedStepSharing.ts`). The function it
  calls is tested, but not that `app/_layout.tsx` calls it at the right time.
- Two real phones that change the same step. The tests stand in for the second phone.
- Losing the connection or closing the app while sharing, on a real phone. Both were tried in the simulators.

## Known problems

- Sheets show a handle but do not close by swiping down yet, and they fade in instead of sliding
  up. `SPECS.md` asks for both (`BottomSheet.tsx`, part 10).
- Seen once in the full browser run, not in 3 repeats: an internal error of the Firestore SDK 11.10.0 ("Unexpected
  state (ID: ca9)") after a block and a reload. If it comes back, look for a newer SDK.
- On a very busy Mac some Firestore and browser tests time out. Run those files again on their own
  before looking for a bug.
- The Terms and Privacy Policy addresses are still empty in `src/config/legalLinks.ts`. The owner
  has to provide them.
- `ProfileService.getFollowing` reads the profile of every followed person. Discover needs only the
  ids, so an ids-only read would save many reads.
- All storage emulators on one Mac share a temp folder, so stopping one deletes the photos of the
  others. Start each with its own: `TMPDIR=<own folder> firebase emulators:start ...`.
- Try Again no longer saves a step twice (`99e22a2`, and `aba2077` for kept drafts): every try uses
  the same step id, and a later try updates the step that was already saved. Two limits, from
  reading the code: someone who discards the form after a lost answer still has the saved step, and
  after an unclear failure the uploaded photos stay in storage even if the step was never saved.
- Leftovers from the merge, all for part 10: the journey timeline has its own `JourneyStepMenu` and should use
  `components/feed/StepMenu`; `OtherProfileMenu.tsx` needs the full-size View while `isChangingPanel` is true, or a fast double click reaches the
  profile behind.
- After an unblock, a step screen that stayed open hides that person's comments until it is opened
  again (`useStepComments.ts`).
- `Toast` has no action button, so toasts offer no "Try Again" as `SPECS.md` asks.
- When several test runs share one Mac, start `web:emulator` once first. Otherwise the run that
  started the server stops it for the others.
- After a step was made private, screens that are already open keep showing it as a quote in other steps until
  they load again. Counts of related people and comments can also be off until then.
- Open fixes, limits of the security rules and the live deploy order are in `data-layer.md`.
