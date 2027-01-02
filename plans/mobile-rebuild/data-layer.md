# Firestore data layer

Part 2 of the 10-part mobile rebuild. `handover.md` has the overall status. Status on 2026-12-30: finished and tested on
the local Firebase emulators, including private steps and step dates. Nothing has been deployed.

## What is done

- Types for steps, users and journey summaries in `packages/shared-types`.
- Firestore controllers in `packages/shared-api-controllers/src/firestore`.
- `FeedService`, `PostService` and `ProfileService` in `frontend/mobile_client/src/services`.
  Screens use these.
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
node --test scripts/firestore/shared/stepTotals.test.mjs scripts/firestore/seed/buildSeedDocuments.test.mjs  # no emulators
cd test/api-tests && yarn test:firestore
```

To test next to emulators that are already running, start a second set on other ports and set
`AUTH_EMULATOR_PORT`, `FIRESTORE_EMULATOR_PORT` and `STORAGE_EMULATOR_PORT` for the tests and scripts.

Test accounts: `jamie@`, `priya@`, `marcus@`, `sofia@` and `theo@example.com`, password `password123`.

After seeding, a backfill dry run must find 0 changes. In the seed, Priya has a private step as the latest one of
"First year with Mira", Theo shared an old step late in "Allotment 14B", and four people were inspired by Jamie's
step about centring clay.

## What the screens should expect

- Hashtags come back lowercase with their `#`.
- A journey's cover is the first photo of its latest step that has one. Private steps never give the cover,
  and the backfill removes a cover that came from one.
- Replies stay when their parent comment is deleted.
- `getStep`, `getProfile` and `getJourneySummary` return `null` when the item is gone.
  Opening someone else's private content throws a permission error.

## Private steps and step dates

Fields in `posts/{id}`:

| Field | Meaning |
| --- | --- |
| `isPrivate` | Who can read the post. Always `journey.isPrivate \|\| isStepPrivate`. Every rule and every query for other people uses only this field. |
| `isStepPrivate` | The author's choice for this one step. Missing means false. In `StepDetails` and `createStep` it is called `isPrivate`. |
| `sharingId` | The try that opened the step, or shared it last while it was open. Missing on a private step and on one that was public from the start. |
| `happenedAt` | When the step happened: the day the author picked, or else the moment of sharing. Required on new posts, and at most one day ahead. |
| `createdAt` | When the step was shared. The same limits as for `happenedAt`. |

- Journeys are ordered by `happenedAt`, then `createdAt`. Feeds are ordered by `createdAt`.
- Everyone can read `stepsCount`, `lastStepAt`, `coverImageUrl` and `updatedAt` of a public journey, and `stepsCount`
  of a user. So these leave private steps out, and saving a private step does not write to them.
- The owner sees numbers with the private steps in them. These come from a query for the own private steps, so they can
  differ from the stored number.
- Home never shows a private step, also not to its owner: `journeySteps` leaves them out. A step
  its owner makes private while it is on screen stays there, marked "Only you", until Home loads again.
- Making a step or journey private takes its words out of the public steps that quote it. Opening it again does not
  bring them back.
- A quote of a deleted step is hidden from readers. It is removed when the step that quotes it opens.
- A new quote must name the real author of the quoted step, because only that person can take it out of someone
  else's step.

Methods in `frontend/mobile_client/src/services`:

| Method | For |
| --- | --- |
| `FeedService.getForYouStories`, `getFollowingStories`, `getCategoryStories` | Home: one step per journey in a page, with `journeySteps`: up to six public steps before it, first one first |
| `FeedService.getCategoryFeed` | Discover: the steps of a category, without the steps before them |
| `PostService.getStepWithNeighbors` | The Step screen, with the steps before and after |
| `PostService.getJourneySteps` | The Journey screen, first step first |
| `PostService.getOwnStepsAround` | New Step: where a new step would stand on the picked day |
| `PostService.getStepsInspiredBy` | All public steps of others that a step inspired |
| `PostService.createStep` | Takes `isPrivate` and `happenedAt` |
| `PostService.setStepPrivate` | Makes a saved step private, or opens it again |
| `PostService.createSharingId`, `undoStepSharing` | An id for one try to open a step, given to `setStepPrivate`, and the undo of that try only |
| `ProfileService.getOwnJourneys` | My Journeys, with the private steps |

## Communities

| Field | Meaning |
| --- | --- |
| `journeys/{id}.community` | One of `COMMUNITY_IDS`, or null for none. Missing means null. |
| `posts/{id}.journeyCommunity` | The copy of it in every post, kept like `journeyCategory`. Missing means null. |

- `updateJourney` with `community` also changes all its steps. `null` takes the journey out of its community, and a
  field that is left out changes nothing.
- An app build that does not know communities cannot add a step to a journey that is in one, so the rules and the app
  go live together, as below.
- The rules know the ids too. Add a new one to `COMMUNITY_IDS` and to `isCommunityValid` in `firestore.rules`.
- The backfill copies the community of a journey to its posts, and never changes the one of a journey.
- In the seed, "Learning my grandmother's Korean" is in `language-learning`.

Methods of `FirestoreFeedController`, both newest first, 20 public steps per page, without people hidden by a block:

| Method | For | Index on `posts` |
| --- | --- | --- |
| `getCommunitySteps(communityId, cursor)` | A community page, steps from partner apps included | `isPrivate`, `journeyCommunity`, `createdAt` |
| `getPartnerAppSteps(source, { learningLanguage }, cursor)` | The page of a partner app | `source`, `isPrivate`, `createdAt`; with a language also `learningLanguage` |

## Steps from partner apps

The partner server shares steps of Woojoolearn learners in Ziririt. It writes past the rules. Fields in `posts/{id}`:

| Field | Meaning |
| --- | --- |
| `source` | The partner app, such as `woojoolearn`. Missing on steps shared in Ziririt. `StepDetails.source` has it too, but leaves out an app that this version does not know. |
| `learningLanguage` | The language the author is learning there, such as `ko`. Only the partner app shows it. Missing when a post is not about one language. |
| `partnerKind`, `partnerTags`, `partnerData` | The partner app's own sort of post, tags for its filters and facts for its card. Ziririt does not show them, but anyone can read them. |

- The rules refuse a new post with one of these fields, and every change to them, also by the owner of the post.
- The authors have ids that start with `wjl_`. Nobody can log in to Ziririt with such an id, so no app can write their
  profile, except their follower counts when someone follows or unfollows them.
- Ids of journeys and posts from the server start with `wjl_` too. The rules keep apps from creating such an id.
- Liking, commenting, following, reporting and blocking work as for everyone else.
- `partnerDeletions/` holds the server's notes on deletions that are not finished. It is closed to apps.
- The app shows "from Woojoolearn" beside the time of such a step: `StepSourceMark`.
- The index on `source`, `isPrivate` and `createdAt` is for the partner server's list of its own public steps. The three
  with one more field are for its filters. Firestore joins them when several filters are used at once. Two more are for
  `partnerTags`, without and with `learningLanguage`.
- **The rules must be live before the partner server starts.** Until then, anyone could put the mark on their own steps.
  The index must be built by then too, or that list fails.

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
- [ ] Seed photos use `127.0.0.1`. The Android emulator reaches them only after `adb reverse tcp:9199 tcp:9199`.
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
- [ ] The rules cannot tell which step a count belongs to. Only the app keeps private steps out of the public
      numbers, the last date and the cover.
- [ ] The rules check a quote when it is written and when its author opens that one step, but not when a whole journey
      opens. All its posts open together, and that would take too many lookups. The app removes quotes of private and
      deleted steps then. A step that becomes private at that very moment can be missed.
- [ ] People can give their own hidden step any title, category or community, and then open it with them: opening alone
      does not compare these copies with the journey. So a step can stand in a community that its journey is not in.
      The same goes for changing only the journey and leaving its steps as they are.
- [ ] The rules cannot check a quote of a step that does not exist, so its author and words can be made up.

Known and accepted for private steps:

- Someone who already has the address of a photo can still open it after the step became private.
- `stepsCount` of a user includes the steps in private journeys.
- Copies of a quote in private steps of other people cannot be found, so they stay stored. The app hides them.
- Someone who has the id of a private step can tell that it exists, because reading it is refused instead of "not found".

## Not checked yet

- [ ] Photo upload from a real phone, on iOS and Android.
- [ ] Renaming and opening a journey with several hundred steps on real Firestore. Its rules may evaluate 1,000
      expressions per request; the emulator counts them per document, and there one step takes about 240.
- [ ] The indexes against real Firestore. The emulator does not enforce them.
- [ ] The backfill on a copy of real data.

## Before a live deploy

Keep this order, and get approval for each step.

1. Deploy the indexes and wait until all of them are built.
2. Write a live version of the backfill, have it reviewed, and try it on a copy of the real data. If quotes without
   `inspiredBy.authorId` turn up there, it also has to fill that in, or remove the quote when the quoted step is private
   or gone. None are expected.
3. Run the backfill on live data.
4. Release the rules and the new app version together.
5. Run the backfill once more, for steps that old app versions added after step 3.
6. Only then start the partner server.

Why the order matters:

- Old app versions cannot sign up, load feeds or post once the new rules are live.
- Without the backfill, old steps are visible only to their owner.
- Without the backfill, old steps have no `happenedAt`. A query sorted by it leaves them out, so they would be missing
  as the step before or after another one, in `journeySteps` on Home, and as the last step on My Journeys.
- Old app versions do not send `happenedAt`, so the new rules refuse their steps.
- The new app must not be out before the new rules: the old ones do not check that a private step stays private.
- Without the backfill, a new user can take the username of an old one.
- Emails already stored in public profiles stay public until the backfill has run.
