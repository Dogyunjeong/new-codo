# Firestore data layer: what is done and what comes next

Part 2 of the 10-part mobile rebuild. Status on 2026-12-27: finished and tested on
the local Firebase emulators. Nothing has been deployed.

## What is done

- Types for steps, users and journey summaries in `packages/shared-types`.
- Firestore controllers in `packages/shared-api-controllers/src/firestore`.
- `FeedService`, `PostService` and `ProfileService` in `frontend/mobile_client/src/services`.
  Screens use these. Methods under "Old screens only" can go once no screen calls them.
- `firestore.rules`, `storage.rules` and `firestore.indexes.json`.
- Test data and a backfill for old documents in `scripts/firestore`. Both reach the emulator only.
- Tests in `test/api-tests/firestore`: 71 for rules and controllers.

## How to run it

From the repo root. Always use the project id `demo-ziririt`, so nothing can reach a live project.

```bash
firebase emulators:start --project demo-ziririt --only auth,firestore,storage
node scripts/firestore/seed.mjs                  # test accounts and content
node scripts/firestore/backfill.mjs              # dry run; add --apply to write
node --test scripts/firestore/backfill.test.mjs
cd test/api-tests && yarn test:firestore
```

Test accounts: `jamie@`, `priya@`, `marcus@`, `sofia@` and `theo@example.com`, password `password123`.

## Next: the app

Parts 4 to 9 need parts 1 (mockups) and 3 (app base). They can run at the same time.

- [ ] Part 4: Home feed, step detail and comments
- [ ] Part 5: New Step
- [ ] Part 6: Profiles, editing, follow lists and settings
- [ ] Part 7: My Journey, journey timeline and journey form
- [ ] Part 8: Discover and search
- [ ] Part 9: Login, signup and password reset, including the type errors in `AuthService` and `services/auth`
- [ ] Part 10: Bring everything together and check every screen

Behaviour the screens should expect:

- Hashtags come back lowercase with their `#`.
- The first photo of a journey becomes its cover.
- Replies stay when their parent comment is deleted.
- `getStep`, `getProfile` and `getJourneySummary` return `null` when the item is gone.
  Opening someone else's private content throws a permission error.

## Next: fixes that need an owner

- [ ] Web sign-in ends in an error (reported by the app base team): `src/services/storage/SecureStorage.ts`
      uses `expo-secure-store`, which has no web version.
- [ ] That same file is ignored by git through the `storage/` line in `.gitignore`, so a fresh
      clone does not have it. Narrow the ignore rule, then commit the file.
- [ ] Usernames come from the part of the email before the `@`, so that part is public. They are
      also not unique. Let people choose a username at sign-up.
- [ ] Seed photos use `127.0.0.1`, which the Android emulator cannot reach.
- [ ] `firebase` and `firebase-admin` are not declared in `test/api-tests/package.json` or the root
      one. The tests and scripts find them only because other workspaces install them.

## Next: limits of the security rules

Rules alone cannot close these. Cloud Functions that own the counts would.

- [ ] Any reader can move a step's comment count by 1 per write without a real comment.
- [ ] People can change their own following, step and journey counts by small amounts.
- [ ] Owners can raise the likes on their own step by deleting and re-adding their like.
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
- Emails already stored in public profiles stay public until the backfill has run.
