# The open line: what the screen teams build with

The user approved this design on 2026-12-28 for five screens: Home, Next Step, Journey, Step and My
Journeys. Inspiration Chain and Hero Journey come later. The mockups, sizes and one table per screen are
in `frontend/mobile_client_designs/purpose/` (start with "What the five screens need" in `NOTES.md`).
The data calls are described in `data-layer.md`, "Private steps and step dates".

## Decided

- "Relate" stays; nothing says "Carry On". "I'm With You" replaces the like, on the same stored data.
- The Active and Ongoing badges stay (`components/journey/JourneyActivityBadge.tsx`).
- A single step can be private.
- No browser runs until all five screens are built. Write unit tests with the code.
- A step that changed your direction is a "Milestone", never a "Turning point" as some mockups say.
- Everyone sees how many people are with an author, not only the author. The number is `likesCount`.

## Shared pieces

All in `frontend/mobile_client/src/`. Each folder's `index.ts` shows what it offers, with the props.

| Folder | What it is |
| --- | --- |
| `components/line` | `LineRow` (one row with its piece of line, dot, face or ring), `LineRing`, `LineFold`, `JourneyTrace` (the short line). Decoration only: screen readers skip it. Uses `react-native-svg` |
| `components/step-line` | Rows with words, built on `LineRow`: the step itself, before and after, inspired by, who related, actions, "What happened next?" |
| `components/step-visibility` | `StepAudienceButton`, `StepVisibilitySheet`, `PrivateStepMark` |
| `components/step-date` | `StepDateSheet`, "When did it happen?" |
| `components/related-steps` | `RelatedStepsSheet`, the list when several people related to a step |
| `components/common/ScreenHeader` | `titleLink` makes the title a link, with a face in front if wanted |
| `contexts/AddStepModalContext` | `lastCreatedStep` has the ids of the step just shared |
| `constants/theme.ts` | Text styles `largeBody`, `question`, `stepWords`, `journeyName` |

## Screen by screen

| Screen | Pieces | Data |
| --- | --- | --- |
| Home | `YourLastStepRow`, `NextStepPrompt`, `RelatedPeopleRow`; per story `PreviousStepRow`, `StepGapText`, `InspiredByRow`, `StepAuthorRow` with `WithYouPeople`, `StepLineActions` (`oneRow`); `RelatedStepsSheet`; two underlined tabs | `PostService.getOwnLastStep`, `FeedService.getForYouStories`, `getFollowingStories` |
| Next Step | `YourLastStepRow`, `InspiredByRow`, `LineRow` with the `hollow` marker, `StepAudienceButton`, `StepVisibilitySheet`, `StepDateSheet`, texts in `create.openLine` | `PostService.getOwnStepsAround`, `createStep` |
| Journey | `StepEntryRow`, `LineFold`, `InspiredByRow`, `RelatedPeopleRow`, `NextStepPrompt`, `JourneyTrace`, `ScreenHeader` with a face, badge, `RelatedStepsSheet` | `ProfileService.getJourneySummary`, `PostService.getJourneyLine`, `setStepPrivate` |
| Step | `PreviousStepRow`, `NextStepRow`, `InspiredByRow` with the quote, `StepAuthorRow`, `WithYouPeople`, `StepLineActions` (`twoRows`), `RelatedPeopleRow`, `RelatedStepsSheet`, `ScreenHeader` with `titleLink` | `PostService.getStepOnLine`, `getStepsInspiredBy`, `setStepPrivate` |
| My Journeys | `JourneyTrace` with `latestSteps` and `getJourneyTraceRingTop`, `LineRing`, `RelatedPeopleRow` without a `position`, badge, `PrivateStepMark` | `ProfileService.getOwnJourneys` |

## Rules for every screen

- Never show others that hidden steps exist: no "stepsCount minus shown", no gap in the words, and no Share
  on a private step (`components/cards/isStepShareable.ts`).
- Home leaves out the reader's own steps, and loads on when a page holds nothing else. It compares journey
  ids across pages, so a journey appears once.
- The line ends dotted only below a journey's last step.
- My Journeys draws the curve to a person who related only for a step on the short line, and leaves out
  the length of a long break at first.
- A back-dated step shows the day it happened, not when it was shared.
- "Who can see it?" also belongs in the menu of your own step. Save there when an option is pressed.
- Use `happenedAt ?? new Date()` for `StepDateSheet`: `null` in the form means today.
- Sheets of Next Step go into the modal's `overlays`, or they open behind it.
- `/journey-form` stays the way to start a journey.
- When a screen is switched, delete what nobody uses any more. Check `ShareBar`, `MyJourneyCard` and
  `JourneyCoverImage`. `StepTimelineCard` stays, Profile uses it.
- The "I'm With You" number, for every reader:
  - Home: `WithYouPeople` as the last child of `StepAuthorRow`. Stories hold no names, so pass
    `totalCount={likesCount}` and only the reader in `people` when `isLikedByMe`.
  - Step: `WithYouPeople` with `likedBy`, the reader when `isLikedByMe`, and `totalCount`.
  - Journey: `StepEntryRow` with `withYouCount`. In someone else's journey add `otherAuthorName`, or it
    says "with you". `likedBy` is empty there, so it reads "87 people are with Emma".
- Show the date of a step from `happenedAt`, not `createdAt`.
- `StepAudienceButton` may be used: `createStep` and `setStepPrivate` save the choice, and changing a
  journey's audience does not open its private steps.
- The quote of a deleted step is gone (`inspiredBy` is null), so a screen must not wait for one.

## Not checked yet

Nothing here has been seen on a screen. Look first at: the thickness of the bends and the joints between
rows on iOS and Android, pressing a face on the line, dots appearing just after the first layout, the
sheets and the calendar with a keyboard and a screen reader, and dark mode.
`react-native-svg` is native code, so every phone and simulator needs a new build of the app.
