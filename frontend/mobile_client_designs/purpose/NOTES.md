# Purpose mockups: what changed and why

Open `index.html`. "Compare with Today" puts each screen beside the one in `../rebuild/`, which the app is built from and which is unchanged. A screen also opens alone, such as `step.html?state=newest&theme=dark`. Nothing here is in the app yet; what the owner decided is under Decisions.

## The purpose

People doing something hard record it one step at a time, good days and bad, in a journey without a deadline or finish line. An honest step helps someone else start or keep going, and their step can do the same for the next person.

## How well today's mockups serve it

**They help:** Up and Down Moment are equal and optional, every step belongs to a journey, inspiration is credited, and nothing counts percentages or streaks.

**Missing**
- Nobody sees what their step led to. "Inspired by" only points back.
- A journey reads newest first, so growth is hard to see, and nothing looks back over it.
- New Step doesn't say who will see it, and a single step can't be private.
- Nothing is made for someone who comes back after a long gap.

**Works against it**
- After 14 days without a step, the badge changes from Active to Ongoing. It measures gaps. (The owner keeps the badge.)
- A heart is the only quick reply, even to "Today I almost gave up on the project".
- Home opens on other people's good news, not on your own journey.

## The idea: the open line

A step alone is an update. Two steps and the time between them are progress. So every screen shows a step with what came before it and what it led to, on one line:

- Down is time. The gap is written in words, in the same tone for any length.
- Right is an Up Moment, left is a Down Moment. Nothing adds up to a score.
- A curve that leaves the line leads to another person: whose step inspired yours, or who related to yours.
- The end is dotted, because the journey goes on.

Growth rings, a library of books and a map of chains were considered too. They hide the words, make small steps feel too small, or are empty on the first day.

## Screens

| Screen | Today | What changed | Why |
|---|---|---|---|
| Start a Journey | New Journey form | One question; the category is asked after the first step | Two forms before the first step is too much |
| Next Step | New Journey Step | You write below your last step; who can see it stands above the text; a date; Keep Draft | A hard day has to be safe to share, and easy to come back to |
| Home | Home | Your own journey first; one story per journey with its previous step | You return to your own line, not to a feed |
| My Journeys | My Journey | The journey as a line instead of a cover photo; who answered your steps | A long break becomes a calm stretch of the line, and without notifications this is where you see answers |
| Journey | Journey | Oldest step first, the middle folded | Beginning and now stand together |
| Step | Step | Before, from whom, what it led to | The promise of the app, visible |
| Inspiration Chain | none | New | Inspiration that travels is in the requirements |
| Choose Steps, Hero Journey | none | New | "Curated collections" of steps are in the requirements |
| Discover | Discover | Hero Journeys and chains first; people through their journeys | Stories before accounts |
| Profile | Profile | "7 people related to your steps" above follower counts | What your steps led to matters more than reach |

Settings, edit profile, sign-in, report and block stay as they are in `../rebuild/`. Search is not drawn here but would change too: today's data finds only the beginning of a title or an exact hashtag, so "burnout" does not find From Burnout to Balance.

**What went away:** category filters on Home (they are in Discover), the Related tab on Profile (each step shows what it came from), People to Follow in Discover, cover photos on journeys, and the number of likes on other people's steps.

## Decisions

The owner decided on December 28, 2026:

| Question | Decision |
|---|---|
| Is the open line the direction? | Yes. Home, Next Step, Journey, Step and My Journeys first; chains and Hero Journeys later |
| "Carry On" instead of "Relate"? | No, Relate stays. The credit reads "Inspired by Emma Chen", as in the app; what a step led to reads "Taylor Morgan related to this step" |
| "I'm With You" instead of a like? | Yes; the saved data stays the same |
| Drop Active / Ongoing? | No, both stay, with today's 14-day rule. A journey without steps shows none, as today |
| Can a single step be private? | Yes, also inside a public journey |

Still open:

| Question | My pick, as drawn | Otherwise |
|---|---|---|
| Hide like counts? | Only the author sees the number on their own step | Show them everywhere, as today |
| "Turning point" or "Milestone"? | Turning point: a hard day can change your direction too, and "milestone" sounds like an achievement | Keep Milestone, the app's word today |
| Who picks the Hero Journeys in Discover? Needed only later | The newest ones first, no picking | You choose them by hand |

## What the five screens need

Home, Next Step, Journey, Step and My Journeys, compared with the app on December 28, 2026.
- **Ready**: in the last commit (`c4ee108`). Line numbers refer to that commit.
- **Being built**: seen in the working tree, not committed. I read parts of it and ran nothing. It changes by the minute, so check there first.
- **Change** / **New**: needed, and not seen in the working tree yet.
- Paths: `M/` is `frontend/mobile_client/src/`, `DL/` is `packages/shared-api-controllers/src/firestore/`, `T/` is `packages/shared-types/src/`.

## Shared components
### The line

All sizes are in points and come from the mockups. The line is decoration: screen readers skip it, because the words beside it say the same.

| Part | Geometry | Status | Used on |
|---|---|---|---|
| Gutter and positions | Gutter 64 wide, 16 padding on the right. Line at x 20 for a Down Moment, 32 for neither, 44 for an Up Moment | Being built, `M/components/line/linePositions.ts` | All five |
| Strokes | Own line 2.5, round, `primary`. Another person's curve 2, `secondaryText`. Dotted, for an open end from y 4 down: 3 wide, one dot every 8 | Being built, `lineStrokes.ts` | All five |
| `LineRow` | Straight from the row's top to the dot, then a curve to the next step's position at the row's bottom: `C x 50, n 50, n 100` in a 100 high row. No line above a first step. Dot centre at y 10 in text rows, 22 in rows with an author, 26 for the step before on Step, 38 for a first step on Step, 12 in the writing row | Being built | Home, Next Step, Journey, Step |
| Markers, `LineRing` | Dot 12, Milestone 18, hollow 16 with a 2.5 border (the step being written), or a face of 32. `LineRing`: circle 32, border 2, plus 14. Face and ring have 3 empty space around them | Being built | Same |
| Another person's curve | Joins: `M64 22 H(x+16) Q x 22 x 40`, row at least 44 high, face 24. Branches: `M x 4 Q x 26 (x+16) 26 H64`, row at least 52 high | Being built (`LineCurve`) | Home, Next Step, Journey, Step |
| `LineFold` | Line at x 32, one bead per hidden step: radius 3 about 12 apart, or 2.25 about 5 apart when there are many. Beside it three quiet lines of the hidden words, then "7 more steps over 12 days" and a chevron. Opened: a 44 high row to close it, then every step | Being built | Journey |
| `JourneyTrace` (short line) | 48 high, last 12 steps, y 12 Up, 24 neither, 36 Down. Dots radius 3, Milestone 5. x from 8 to width − 48. Space between dots is `1 + log2(1 + days)`. Ends dotted. 324 wide beside the ring, 358 without. No steps: 24 high, dotted | Being built | My Journeys, Journey of someone else |
| Newly added step | Line runs down 280 ms, dot lands in 140, line runs on 120. No movement with reduced motion | Being built | Journey |

`react-native-svg` 15.11.2 is being added. It is native code: **every phone and simulator needs a new build** before it can show any of these screens. Draw the paths in measured points (`onLayout`); I have not checked that a stretched `viewBox` keeps the stroke width on Android.

### Other components
| Component | Status | What is needed | Used on |
|---|---|---|---|
| `step-line/WithYouButton` | Being built | At least 44 high, heart 18, filled when on, no number. The cards in Profile and Discover (`StepReactionCounts`) still show the number to everyone. **Still open; one switch**: `WithYouPeople` and `StepReactionCounts` are the only two places that show it | Home, Step |
| Who is with the author | Being built (`WithYouPeople`) | Faces and one line of words. Own step: names and number. Others' step: names, no number | Journey, Step |
| `StackedAvatars` | Being built | Up to 3 faces of 24, overlapping by 8, 2 ground ring outside the face. `Avatar`'s own border is drawn inside it (`M/components/common/Avatar.tsx:21-26` has the sizes) | Home, Journey, Step, My Journeys |
| Who related | Being built (`RelatedPeopleRow`), list of several new | One person: open their step. Several: a `BottomSheet` with one row per step | All but Next Step |
| `StepLineActions` (Relate, I'm With You, comments, save) | Being built | Relate: outline, 44 high on Home. Full width, 48 on Step: primary, but outline when the step is a Down Moment | Home, Step |
| `PreviousStepRow`, `YourLastStepRow`, `StepAuthorRow`, `StepEntryRow`, `StepGapText`, `InspiredByRow`, `NextStepPrompt`, `NextStepRow` | Being built in `step-line/` | Use these rows; do not write new ones in the screens | All five |
| `StepAudienceButton`, `StepVisibilitySheet`, `PrivateStepMark` | Being built | In a private journey only the mark, no choice | Next Step, Step, Journey, My Journeys, Home |
| `StepDateSheet` | Being built | Cells 44, circle 36, no days to come | Next Step |
| Text styles | `StepContent` sizes being built, the rest new in `M/constants/theme.ts:100-115` | Regular 16/24, 18/24, 18/28 and 20/28. Today screens write the numbers themselves. Colours need no additions | All five |
| Photos | Change `M/components/cards/StepPhotos.tsx` | One photo 192 high, two beside each other 96 high, 8 apart | Home, Journey, Step |
| `ScreenHeader` | Change (`M/components/common/ScreenHeader.tsx:85-94`) | The title is plain text, 50–70% wide. Needed: a title that can be pressed (journey name on Step, face and name on someone else's Journey), about 294 wide | Journey, Step |
| Home tabs | Change `M/components/feed/HomeFeedTabs.tsx` | Only For You and Following, as underlined tabs (`UnderlineTabRow` is ready). Categories stay in Discover | Home |
| `JourneyActivityBadge`, `BottomSheet`, `ConfirmDialog`, `EmptyState`, `ErrorState`, `SkeletonBlock`, `Toast`, `SectionBand` | Ready | The badge stands beside the journey's name. Skeletons need the shape of the line | All five |

After the switch, check who still uses `ShareBar`, `MyJourneyCard` and `JourneyCoverImage` and delete what nobody does. `StepTimelineCard` stays: Profile uses it. Journey covers stay in Discover, so the cover must still be kept up.

### Copy
Being built in `common.stepLine`, `stepVisibility` and `stepDate`: gaps, "What happened next/since?", "Inspired by", "related to", "I'm With You", audience, date. Still needed:

- **Next Step**: titles "Next Step" and "First Step" (today "New Journey Step", `M/i18n/locales/en/create.ts:2`), "Where are you starting from?", "What did you do with it?", "What happened for you?" after a Down Moment, "The rest is optional.", "Hard days belong here too.", "Save" instead of "Share" when only you can see it, "Couldn't share your step. Your words are still here."
- **My Journeys** instead of "My Journey" (`common.ts:16`, `myJourneys.ts:2`).
- **Journey**: "Only you can see this journey", "7 more steps over 12 days", "Where does this journey belong?" with "Not Now". **Step**: "This is where Emma is now."
- **Milestone or Turning point**: still open, and only a change of text (`common.stepLine.meta.milestone`, `create.ts`, the card badge). Until the owner decides, the app's word, Milestone.

## Data
Written against the types and calls the data layer team is building (`T/steps/StepLine.type.mts`, `StepDetails.type.mts`, `T/journeys/OwnJourney.type.mts`, `M/services/`). All uncommitted and still changing.

**Private steps:** `isStepPrivate` on the stored step is the author's choice, and `isPrivate` decides who can read: true when the journey or the step is private. I would keep this model. Every query and rule already filters on `isPrivate`, and with one field alone a journey made private and public again would publish its hidden steps. Careful with the name: on `StepDetails`, `isPrivate` means only this step; for the journey, read `journey.isPrivate`.

### What serves what
| Call | Fields | Screen elements |
|---|---|---|
| `FeedService.getForYouStories`, `getFollowingStories` | `StepStory`: the step, `previousStep`, `outcome`, `inspiredBy.authorDisplayName` | Home: story, step before, inspired by, who related |
| `PostService.getOwnLastStep` | `StepStory` or null | Home: your own journey on top |
| `PostService.getOwnStepsAround(journeyId, day)` | `previousStep`, `nextStep` | Next Step: your last step above the text, and both dates in `StepDateSheet` |
| `PostService.createStep` | New `isPrivate`, `happenedAt`; returns the saved step | Next Step: audience, date |
| `PostService.getJourneyLine` | `JourneyLineStep[]`, first step first: `outcome`, `likedBy` | Journey: line, fold, short line, just added. The last item is where the author is now |
| `PostService.getStepOnLine` | `StepOnLine`: adds `previousStep`, `nextStep` | Step: everything but comments. `nextStep` null: "This is where Emma is now" |
| `PostService.getStepsInspiredBy` | `StepDetails[]` | Home, Journey, Step: the list when several people related |
| `PostService.setStepPrivate` | | Journey, Step: change who sees a step |
| `ProfileService.getOwnJourneys` | `latestSteps` (12), `lastStep`, `latestAnswer`, `activity` | My Journeys: line, last step, who is with you, who related, badge |

### Missing for a screen
| Screen | Gap | What I would do |
|---|---|---|
| Home | `getOwnLastStep` takes the step shared last, "whatever day it is about". After adding a step from May, Home says "Your last step, May 13" while Journey ends with June | Sort by `happenedAt`. The data team has taken this over |
| Home | `StepStory` has no `nextStep`, so a back-dated story would get the dotted end although the journey goes on | Add `isLastStep` (the step's `journey` holds no last date to compare with) |
| Home | One journey per page only, as their comment says. Today's list compares step ids (`M/hooks/feed/homeFeedState.ts:36-46`) | Compare journey ids too, in the screen |
| Home | For You also holds your own steps, so your journey can appear twice | Leave them out in the screen, and load on when a page holds nothing else (as `M/hooks/discover/loadDiscoverContent.ts` does) |
| Home | Null from `getOwnLastStep` does not tell "no journey" from "journey without steps" | Ask `getJourneySummaries` only then |
| Journey | `likedBy` is filled only for the owner; the type does not say so. Visitors get an empty list | Fine as drawn: show no row to visitors. Say it in the type |
| My Journeys | `latestAnswer.ownStep` can be older than the 12 steps on the line, and `JourneyTrace` draws its curve only from the first dot | Draw the curve only when it is that first step; otherwise just the words |
| My Journeys | `latestAnswer` needs `inspiredBy.authorId`, which old quotes lack, so old answers show on Step but not here | Accept, or fill it in with the backfill |
| My Journeys | Nothing stores when you last looked, and `JourneyTrace` gives no position for the length of a long break | Show the latest answer whenever it came, and leave the length out at first. The mockup's width for it is drawn by hand, so its rule is uncertain |
| Next Step, Journey | `notifyStepCreated()` passes nothing (`M/contexts/AddStepModalContext.tsx:16`), so Journey cannot open at the new step | Pass on the step that `createStep` returns |
| Next Step | Drafts drop unknown fields (`M/hooks/create/parseNewStepDraft.ts:80-89`) | Keep `isPrivate` and `happenedAt` (see leaks) |

"Where does this journey belong?" can use today's fields: ask once after the first step when the category is `other`, which is also what "never asked" is stored as (`DL/FirestoreProfileController.mts:167`).

### Leaks that may be overlooked
Not repeated here: feeds, search, explore, saved steps, journey count, last date, cover, profile step count, quotes in "Inspired by", step before and after. The team knows those.

| Place | What happens | Fix |
|---|---|---|
| **Saving a journey** | Copies the journey's `isPrivate` onto every step, twice (`DL/journeyPostSync.mts:30-35`, `47-54`; not changed yet). With the new rules one hidden step makes the write fail, so a public journey could not even be renamed. Without them it would publish the step | Write `journey.isPrivate \|\| isStepPrivate` in both passes |
| **Opening a journey** | A step in it may quote another step of yours that stays hidden. The new rules skip this check on purpose and leave it to the app | Remove such quotes before opening |
| **Quotes in other people's private steps** | You cannot find or change them. When their step opens, your hidden words appear | Check the quoted step again when a step or journey opens |
| **Drafts** | A saved draft forgets "Only you" and is then shared with everyone | Keep the field. When it cannot be read, choose Only you |
| **Sending again** after a lost answer, with another audience | Same step id, but totals were moved for the old audience | Compare saved and new audience, move totals once |
| Share | Step always offers it (`M/components/feed/step-detail/StepDetailActions.tsx:46-51`), Journey checks only the journey (`JourneyTimeline.tsx:65`) | Hide it when `step.isPrivate` or `journey.isPrivate` |
| Journey's `updatedAt` | Anyone can read it on a public journey, so it tells that something was added | Do not touch it for a private step |
| Photo address | Works without rules (`storage.rules:5-7`): whoever opened the step before keeps the photo | Accept, or upload the photo again when hiding |
| Fold, gaps, "First step" | Safe with their calls, as long as screens count what they received and never `stepsCount` minus shown | No text such as "2 hidden" |
| Comments, likes, reports; notifications | Safe: reading them needs the right to read the step. Notifications do not exist | Leave private steps out when they come |

**Going live, in this order:** indexes, backfill, then rules together with the app. Before the backfill, old steps have no `happenedAt`: "step before" stays empty and they look like first steps. The new rules demand the field, so **an app that is not updated can no longer share a step**. The emulator does not check indexes; missing ones show only on a real project.

## Screen by screen
"Not ready" means a part above is still being built, or new.
### Home
| Element | Component | Data | Ready today? |
|---|---|---|---|
| Your own journey on top; "What happened since?" from 14 days, like Ongoing | `LineRow`, `LineRing`, `getNextStepQuestion` | `getOwnLastStep` | Not ready |
| New person, or journeys without steps (not drawn) | Ring with "Where are you starting from?" | Own journeys | Data ready |
| Story with the step before, inspired by, who related | `LineRow`, `InspiredByRow`, `RelatedPeopleRow` | `StepStory` | Not ready |
| I'm With You, comments, Relate, menu | See above | Same saved likes | Data ready, look changes |
| Following, empty, loading, error | Tabs, `EmptyState`, `ErrorState` | Feeds | Ready. Your own journey stays visible when the feed fails |

### Next Step
| Element | Component | Data | Ready today? |
|---|---|---|---|
| Your last step above the text | `LineRow` | `getOwnStepsAround` | Not ready |
| Inspired by, and the matching question | Curve row | Inspiration in the form | Data ready, name not |
| Moment, Milestone, photos, link | Existing form parts, new look | Same | Data ready |
| Who can see it, when it happened | `StepAudienceButton`, `StepDateSheet` | `isPrivate`, `happenedAt` | Not ready |
| Keep Draft, sharing, error | Existing dialog and storage | Two new draft fields | Change |

### Journey
| Element | Component | Data | Ready today? |
|---|---|---|---|
| Name, count, since when, badge | Header, `JourneyActivityBadge` | `JourneySummary`. "Since" is the earlier of the first step and the journey's start | Data ready |
| Steps, oldest first, middle folded | `LineRow`, `LineFold` (today newest first, `JourneyTimelineList.tsx:12`) | `getJourneyLine`; today's query loads all steps too | Can be built now |
| With you, inspired by, related, Only you | Rows above, `PrivateStepMark` | `likedBy`, `outcome`, `isPrivate` | Not ready |
| Just added, category question | Line drawing, category sheet | New step's id | Change |
| Someone else's journey | Face and name in the header, `JourneyTrace` | Public steps only | Component not ready |
| No steps, private, menu, loading, error | Existing parts | Same | Data ready |

### Step
| Element | Component | Data | Ready today? |
|---|---|---|---|
| Journey name in the header; words, photos, hashtags, link | `ScreenHeader`, `StepContent`, `StepPhotos` | `step.journey` and today's fields | Data ready, looks change |
| Before and next, inspired by, who related | `LineRow`, curve rows | `getStepOnLine` | Not ready |
| With you, Relate | See above | Likes, `likedBy` | Button yes, names no |
| Comments, menu, loading, not found | Existing. Keep the limit of 500 (`T/steps/StepDetails.type.mts:6`); the mockup says 200 | Same | Ready, but Share must hide on private steps |
| Your own step (its "Only you" mark is not drawn) | `PrivateStepMark`; "What happened next?" when it is your last | `isPrivate`, `nextStep` | Not ready |

### My Journeys
| Element | Component | Data | Ready today? |
|---|---|---|---|
| Name, badge, last step | Row, `JourneyActivityBadge` | `OwnJourney.lastStep` | Not ready |
| Short line and ring | `JourneyTrace`, `LineRing` | `latestSteps` | Not ready |
| Who related, empty, loading, error | Grey curve and one line; existing parts | `latestAnswer` | Not ready; the states are |

### Without Inspiration Chain and Hero Journey
| In the mockups | Until then |
|---|---|
| Home: "You're in this chain"; Next Step: example of Emma's first step; Journey menu: "Make a Hero Journey" | Leave out |
| Home: Emma's story for new people | The ordinary feed |
| Step: "Then Priya, then Alex" | Leave out; show only who related directly, and open that one step or the list |
| New "Start a Journey" screen (not one of the five) | Keep `/journey-form` |

## Build order
1. **Private steps, all layers**: types, rules, saving, journey sync, drafts, counts, scripts, tests. The audience button must not appear in any screen before this is done.
2. **At the same time**: line components, text styles, header, copy, and a new native build.
3. **Day it happened** (backfill, indexes, steps before and after), then **people** (who related, who is with the author, names).
4. **Screens**: Next Step first, because it creates the new data; Home and Step; Journey and My Journeys. Then delete the unused parts.

**Can be built before the data is ready:** all line components, gap words, Journey oldest first with its fold, the badge, two tabs on Home, one story per journey, Relate and I'm With You without names, Milestone, the category question.<br>
**Has to wait:** audience and "Only you" marks, the date, who related, the names of those with you, My Journeys' last private step.

**Chosen here, easy to change**
1. *Changing who sees an existing step* is in the menu of your own step: open yesterday's step, tap the menu, choose Only you. The other way would be to delete the step and write it again.
2. *A back-dated step in the feed* shows the day it happened ("May 13"), not when it was shared ("2h ago"). The dotted end stands only below a journey's last step.

## Later

- Inspiration Chain: the first step of a chain has to be saved with every step, also for old steps.
- Hero Journeys: a new collection with rules, reporting and taking down. Sharing outside the app needs a web page.
- Discover and Profile with the short line, and search that finds words in the middle of a title.

## Risks

- Chains are rare in the beginning, so every chain part hides when it is empty.
- Drawn too thin or grey, the line is an ordinary timeline. Keep it dark.
