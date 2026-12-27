# Firestore data layer

Part 2 of the 10-part mobile rebuild. `handover.md` has the overall status. Status on 2026-12-27: finished and tested on
the local Firebase emulators. Nothing has been deployed.

## What is done

- Types for steps, users and journey summaries in `packages/shared-types`.
- Firestore controllers in `packages/shared-api-controllers/src/firestore`.
- `FeedService`, `PostService` and `ProfileService` in `frontend/mobile_client/src/services`.
  Screens use these. Methods under "Old screens only" can go once no screen calls them.
- `firestore.rules`, `storage.rules` and `firestore.indexes.json`.
- Test data and a backfill for old documents in `scripts/firestore`. Both reach the emulator only.
- Tests for rules and controllers in `test/api-tests/firestore`.

## How to run it

From the repo root. Always use the project id `demo-ziririt`, so nothing can reach a live project.

```bash
firebase emulators:start --project demo-ziririt --only auth,firestore,storage
node scripts/firestore/seed.mjs                  # test accounts and content
node scripts/firestore/backfill.mjs              # dry run; add --apply to write
node --test scripts/firestore/backfill.test.mjs
cd test/api-tests && yarn test:firestore
```

To test next to emulators that are already running, start a second set on other ports and set
`AUTH_EMULATOR_PORT`, `FIRESTORE_EMULATOR_PORT` and `STORAGE_EMULATOR_PORT` for the tests and scripts.

Test accounts: `jamie@`, `priya@`, `marcus@`, `sofia@` and `theo@example.com`, password `password123`.

## What the screens should expect

- Hashtags come back lowercase with their `#`.
- A journey's cover is its newest step photo: the first photo of the last step that has one.
- Replies stay when their parent comment is deleted.
- `getStep`, `getProfile` and `getJourneySummary` return `null` when the item is gone.
  Opening someone else's private content throws a permission error.

## Report, block and usernames

- `SafetyService`: `reportStep(stepId, reason)`, `blockUser`, `unblockUser` and `getBlockedUsers`.
  Reporting or blocking twice succeeds.
- A block hides both people from each other in feeds, explore, search, comments and people lists,
  and ends follows both ways. Unblocking does not bring the follows back.
- `ProfileService`: `suggestUsername`, `checkUsername` and `chooseUsername`.
- Every new profile starts with a free made-up username such as `brave_little_comet` and
  `isUsernameChosen: false`. Choosing or keeping a name with `chooseUsername` sets it to true.
- `usernames/{username}` makes a username unique. The backfill reserves the names of old users.
- Reports are stored in `reports/`. The app has no screen for them: read them in the Firebase console.

## Next: fixes that need an owner

- [ ] Decide who reads reports, how often, and how they remove a step.
- [ ] Seed photos use `127.0.0.1`, which the Android emulator cannot reach.
- [ ] `firebase` and `firebase-admin` are not declared in `test/api-tests/package.json` or the root
      one. The tests and scripts find them only because other workspaces install them.

## Next: limits of the security rules

Rules alone cannot close these. Cloud Functions that own the counts would.

- [ ] Any reader can move a step's comment count by 1 per write without a real comment.
- [ ] People can change their own following, step and journey counts by small amounts.
- [ ] Owners can raise the likes on their own step by deleting and re-adding their like.
- [ ] A blocked person can still read public content outside the app, and can find out who blocked
      them. The rules only stop follows, likes and comments; the app hides the rest.
- [ ] People can lower their own follower count.
- [ ] `createdAt` is set by the app and not checked, so someone can date a step in the future.

## Not checked yet

- [ ] The services inside the running app. They were only typechecked; the controllers under them were tested.
- [ ] Photo upload from a real phone, on iOS and Android.
- [ ] The indexes against real Firestore. The emulator does not enforce them.
- [ ] The backfill on a copy of real data.

## Before a live deploy

Keep this order, and get approval for each step.

1. Deploy the indexes and wait until all of them are built.
2. Write a live version of the backfill, have it reviewed, and try it on a copy of the real data.
3. Run the backfill on live data.
4. Release the rules and the new app version together.

Why the order matters:

- Old app versions cannot sign up, load feeds or post once the new rules are live.
- Without the backfill, old steps are visible only to their owner.
- Without the backfill, a new user can take the username of an old one.
- Emails already stored in public profiles stay public until the backfill has run.
