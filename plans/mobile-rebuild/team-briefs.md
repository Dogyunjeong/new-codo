# Team briefs, parts 4 to 10

Parts 4 to 9 are done; only part 10 is open. The briefs are kept as they were given, so they can name files that have
moved since. Read `handover.md` first: it has the status, and it replaces some things below.

- The design is now the post cards after the pictures in `frontend/mobile_client_designs/`. Where a mockup in `rebuild/`
  differs from a picture, the picture counts.
- "Bring in the branches of parts 1, 2 and 3" is done. All three are on `feat/integration`.
- `src/services/storage/` now belongs to part 9. Web sign-in is already fixed there.
- The old methods, mapper files, `services/monitoring` and `services/security` that step 3 of part 10 names are gone.

## Part 4: Home feed, step detail and comments

- Team: home feed
- Starts after parts: 1, 2, 3
- Subagents: none
- Owns: `frontend/mobile_client/app/(tabs)/index.tsx`, `frontend/mobile_client/app/step/`, `frontend/mobile_client/src/components/feed/`, `frontend/mobile_client/src/hooks/feed/`, `frontend/mobile_client/src/i18n/locales/en/feed.ts`, `frontend/mobile_client/e2e_test/web/feed/`

PROJECT: Ziririt (shown as "HeroJourney"), a journey sharing app. Expo / React Native app in frontend/mobile_client, talking directly to Firestore. First bring in the branches of parts 1 (mockups), 2 (data) and 3 (app base), and read their reports, claude.md and frontend/mobile_client_designs/rebuild/SPECS.md. Code style: early return, no else, blank line before if, no components inside components, explicit names, one responsibility per file.

GOAL: Home and step detail as in the mockups 'home' and 'step-detail' and in Home.png, with real data.

DO:
- Home (app/(tabs)/index.tsx): app name header (no bell or mail icon: nothing is behind them), the 'Share your next step...' bar that opens New Step, tabs For You, Following and the categories, and a list of StepCard. Use FeedService.getForYouStories, getFollowingStories and getCategoryStories with nextCursor for endless scroll, pull to refresh, and reload when createdStepsCount from the New Step context changes. Load once on open: today the screen loads twice.
- Card actions: like and unlike, and save and unsave, change at once and go back with a message if saving fails. Comment opens /step/[stepId]. Relate calls showModal({ inspiredByStepId }). The author opens /user/[userId], the journey opens /journey/[journeyId]. The three-dot menu offers delete, with confirmation, on my own steps; hide the menu on others' steps.
- Step detail (app/step/[stepId].tsx): the full step, all photos, the link, who inspired it, comments with replies, add a comment (500 characters), delete my own.
- Loading, empty and error states with retry. A good empty text for Following, with a link to Discover.
- Data loading goes into hooks in src/hooks/feed. All text goes in src/i18n/locales/en/feed.ts. Use useTheme(), the common components and the shared cards; do not make copies of them. Remove files in src/components/feed that you no longer use.

LIMITS: change only your listed paths. No new packages. If a shared component or service has a bug, work around it as little as possible and report it with file and line; do not edit it, because five other teams are working at the same time. Use only the emulators with project demo-ziririt, never a live Firebase project.

CHECK: start emulators, seed and web preview with the commands from parts 2 and 3. Playwright specs in e2e_test/web/feed: switch tabs, like and unlike and still correct after reload, save, scroll to load more, add and delete a comment, empty Following for a user who follows no one, error state with retry. Typecheck has no errors in your files. Take screenshots in light and dark and compare them with the mockups. Say plainly if anything could not be run.

FINISH: push your branch. Report its name, what works, test results and any problems in shared code.

## Part 5: New Step that really saves

- Team: new step
- Starts after parts: 1, 2, 3
- Subagents: Photo picking and preview; Journey picker and inspiration picker
- Owns: `frontend/mobile_client/src/screens/AddNewStepModal.tsx`, `frontend/mobile_client/src/components/create/`, `frontend/mobile_client/src/hooks/create/`, `frontend/mobile_client/src/i18n/locales/en/create.ts`, `frontend/mobile_client/e2e_test/web/create/`

PROJECT: Ziririt (shown as "HeroJourney"), a journey sharing app. Expo / React Native app in frontend/mobile_client, talking directly to Firestore. First bring in the branches of parts 1 (mockups), 2 (data) and 3 (app base), and read their reports, claude.md and frontend/mobile_client_designs/rebuild/SPECS.md. Code style: early return, no else, blank line before if, no components inside components, explicit names, one responsibility per file. Look up the current expo-image-picker docs before using it.

GOAL: the New Step modal as in 'Add New Step.png', add-new-step-requirements.md and the mockup 'new-step'. Today Share only writes to the console and nothing is saved.

DO:
- Journey picker: my journeys from ProfileService.getJourneySummaries, last used one chosen first, preset from modalParams.journeyId, with 'New journey' opening /journey-form. With no journeys yet, guide the user to create the first one.
- Text with a 500 character limit and counter, hashtags taken from the text, a milestone switch.
- Photos from camera and gallery (up to 4) with preview and remove, and a clear message when permission is refused. On web only the gallery is offered; branch once, in one place, and say why. One link, checked for a valid http(s) address. No video button: video comes later.
- 'Up moment' or 'Down moment', optional, can be switched off again.
- Inspiration: pick from saved steps or search, or preset from modalParams.inspiredByStepId; show it with a remove button.
- Share uses PostService.createStep, is disabled until journey and text are there, shows progress, cannot send twice, and keeps everything if it fails. On success: notifyStepCreated(), close, short message.
- Draft: closing with content asks to keep or discard; a kept draft (AsyncStorage) returns next time.
- The form state goes in one hook in src/hooks/create. All text goes in src/i18n/locales/en/create.ts. Use useTheme() and the common components. The keyboard must not cover the field or Share.

LIMITS: change only your listed paths. No new packages. If a shared component, the modal context or a service has a bug, work around it as little as possible and report it with file and line; do not edit it, because five other teams are working at the same time. Use only the emulators with project demo-ziririt, never a live Firebase project.

CHECK: start emulators, seed and web preview with the commands from parts 2 and 3. Playwright specs in e2e_test/web/create: share text only; share with photo, link and moment and find it in Firestore with a working photo address; Relate preset; double tap makes one step; failure keeps the text; draft returns; user without journeys. Typecheck has no errors in your files. Take screenshots in light and dark and compare them with the mockups. The camera cannot be tested in a browser: say so.

FINISH: push your branch. Report its name, what works, test results and any problems in shared code.

## Part 6: Profiles, editing, follow lists and settings

- Team: profile screens
- Starts after parts: 1, 2, 3
- Subagents: Edit profile and settings; Follow lists and follow button
- Owns: `frontend/mobile_client/app/(tabs)/profile.tsx`, `frontend/mobile_client/app/user/`, `frontend/mobile_client/app/follow-list/`, `frontend/mobile_client/app/edit-profile.tsx`, `frontend/mobile_client/app/settings.tsx`, `frontend/mobile_client/src/components/profile/`, `frontend/mobile_client/src/hooks/profile/`, `frontend/mobile_client/src/i18n/locales/en/profile.ts`, `frontend/mobile_client/e2e_test/web/profile/`

PROJECT: Ziririt (shown as "HeroJourney"), a journey sharing app. Expo / React Native app in frontend/mobile_client, talking directly to Firestore. First bring in the branches of parts 1 (mockups), 2 (data) and 3 (app base), and read their reports, claude.md and frontend/mobile_client_designs/rebuild/SPECS.md. Code style: early return, no else, blank line before if, no components inside components, explicit names, one responsibility per file.

GOAL: profile screens as in Profile.png, 'Profile section (hidden with scroll down).png' and the mockups profile-own, profile-other, edit-profile, follow-list and settings. Today followers and following are fixed numbers (432 and 156), tags and bio are made up, and Edit does nothing.

DO:
- Own profile (app/(tabs)/profile.tsx) and others' profile (app/user/[userId].tsx) share one profile view. Own: Edit and settings buttons, tabs My Steps, Saved, Related. Other: Follow/Unfollow, only their steps, no private journeys. Opening my own id shows my own profile.
- Real name, username, bio, interests and counts from ProfileService.getProfile; journeys from getJourneySummaries in a sideways list, with View All (own: My Journey tab; other: a full list inside the profile view). Tabs stay at the top while scrolling.
- Steps with StepTimelineCard: like, save, comment (opens /step/[stepId]), share through the system share sheet with a plain text of the step, delete my own with confirmation. Reload when createdStepsCount changes.
- Follow and unfollow change at once and go back if saving fails. Follow lists (app/follow-list/[userId].tsx) with two tabs and a follow button per person.
- Edit profile: photo, display name, bio, interests; checks input, shows saving, calls updateOwnProfile and then updateUser from AuthContext so the whole app shows the new name.
- Settings: account email, app version, sign out with confirmation. Leave out anything without a working feature.
- Loading, empty and error states with retry. Data loading goes into hooks in src/hooks/profile. All text goes in src/i18n/locales/en/profile.ts. Use useTheme(), the common components and shared cards; remove files in src/components/profile that you no longer use, after checking that nothing imports them.

LIMITS: change only your listed paths. No new packages. If a shared component, AuthContext or a service has a bug, work around it as little as possible and report it with file and line; do not edit it, because five other teams are working at the same time. Use only the emulators with project demo-ziririt, never a live Firebase project.

CHECK: start emulators, seed and web preview with the commands from parts 2 and 3. Playwright specs in e2e_test/web/profile: real counts; follow then unfollow changes both people's counts and stays after reload; edit name and bio stays after reload; Saved and Related show the right steps; another person's private journey is not visible; sign out goes to login. Typecheck has no errors in your files. Take screenshots in light and dark and compare them with the mockups. Say plainly if anything could not be run.

FINISH: push your branch. Report its name, what works, test results and any problems in shared code.

## Part 7: My Journey, journey timeline and journey form

- Team: journeys
- Starts after parts: 1, 2, 3
- Subagents: Create and edit form
- Owns: `frontend/mobile_client/app/(tabs)/journey.tsx`, `frontend/mobile_client/app/journey/`, `frontend/mobile_client/app/journey-form.tsx`, `frontend/mobile_client/src/components/journey/`, `frontend/mobile_client/src/hooks/journey/`, `frontend/mobile_client/src/i18n/locales/en/journey.ts`, `frontend/mobile_client/e2e_test/web/journey/`

PROJECT: Ziririt (shown as "HeroJourney"), a journey sharing app. Expo / React Native app in frontend/mobile_client, talking directly to Firestore. First bring in the branches of parts 1 (mockups), 2 (data) and 3 (app base), and read their reports, claude.md and frontend/mobile_client_designs/rebuild/SPECS.md. Code style: early return, no else, blank line before if, no components inside components, explicit names, one responsibility per file.

GOAL: the journey screens as in the mockups my-journeys, journey-detail and journey-form. The app is about progress, not completion: no percentages and no 'completed'. Say 'journey', never 'goal'.

DO:
- My Journey (app/(tabs)/journey.tsx): my journeys with JourneyCard, a button for a new one, pull to refresh, a friendly empty state.
- Journey detail (app/journey/[journeyId].tsx): title, description, category, privacy mark, step count and a timeline of steps in the order they happened, using StepTimelineCard. The owner can add a step with showModal({ journeyId }), edit, and delete with a confirmation that says the steps are deleted too. Others see the author with a link to /user/[userId]. A private or deleted journey shows a clear 'not available' message. Reload when createdStepsCount changes. Likes and saves on the timeline work.
- Journey form (app/journey-form.tsx, edit when journeyId is given): title (required), description, category, emoji, colour, public or private, with a live preview. Explain in one line what private means. Uses ProfileService.createJourney and updateJourney; no double sending; keeps the input if saving fails. After creating, go to the new journey; if the form was opened from New Step, go back there.
- Loading, empty and error states with retry. Data loading goes into hooks in src/hooks/journey. All text goes in src/i18n/locales/en/journey.ts. Use useTheme(), the common components and shared cards; do not make copies of them.

LIMITS: change only your listed paths. No new packages. If a shared component or service has a bug, work around it as little as possible and report it with file and line; do not edit it, because five other teams are working at the same time. Use only the emulators with project demo-ziririt, never a live Firebase project.

CHECK: start emulators, seed and web preview with the commands from parts 2 and 3. Playwright specs in e2e_test/web/journey: create, edit, delete with its steps gone; a journey switched to private disappears for another signed-in user; the timeline order is right; empty state for a new user; error state with retry. Typecheck has no errors in your files. Take screenshots in light and dark and compare them with the mockups. Say plainly if anything could not be run.

FINISH: push your branch. Report its name, what works, test results and any problems in shared code.

## Part 8: Discover and search

- Team: discover
- Starts after parts: 1, 2, 3
- Subagents: none
- Owns: `frontend/mobile_client/app/(tabs)/discover.tsx`, `frontend/mobile_client/app/search.tsx`, `frontend/mobile_client/src/components/discover/`, `frontend/mobile_client/src/hooks/discover/`, `frontend/mobile_client/src/i18n/locales/en/discover.ts`, `frontend/mobile_client/e2e_test/web/discover/`

PROJECT: Ziririt (shown as "HeroJourney"), a journey sharing app. Expo / React Native app in frontend/mobile_client, talking directly to Firestore. First bring in the branches of parts 1 (mockups), 2 (data) and 3 (app base), and read their reports, claude.md and frontend/mobile_client_designs/rebuild/SPECS.md. Code style: early return, no else, blank line before if, no components inside components, explicit names, one responsibility per file.

GOAL: replace the 'Coming Soon' page with a working Discover tab and search, as in the mockups discover and search-results. Keep it simple: no recommendation logic beyond what the data service gives.

DO:
- Discover (app/(tabs)/discover.tsx): search bar that opens /search, category pills, journeys to explore in a sideways list and popular steps below, from FeedService.getExplore and getCategoryFeed. Pull to refresh.
- Search (app/search.tsx): the field is focused on open, searches 300 ms after typing stops, ignores late answers to older text, and shows people, journeys and steps in tabs, from FeedService.search. Text starting with # goes straight to steps. A clear button, a useful empty result text, and a start state that suggests categories. Search matches the start of names and titles, so tell the user what they can search for.
- Cards open /user/[userId], /journey/[journeyId] and /step/[stepId]; like, save and Relate work as on Home.
- Loading, empty and error states with retry. Data loading goes into hooks in src/hooks/discover. All text goes in src/i18n/locales/en/discover.ts. Use useTheme(), the common components and shared cards; do not make copies of them.

LIMITS: change only your listed paths. No new packages. If a shared component or service has a bug, work around it as little as possible and report it with file and line; do not edit it, because five other teams are working at the same time. Use only the emulators with project demo-ziririt, never a live Firebase project.

CHECK: start emulators, seed and web preview with the commands from parts 2 and 3. Playwright specs in e2e_test/web/discover: explore shows seeded content; a category filters it; search finds a person, a journey and a #hashtag; a private journey never appears for another user; no-result text; fast typing shows only the last answer. Typecheck has no errors in your files. Take screenshots in light and dark and compare them with the mockups. Say plainly if anything could not be run.

FINISH: push your branch. Report its name, what works, test results and any problems in shared code.

## Part 9: Login, signup and password reset

- Team: sign-in
- Starts after parts: 1, 2, 3
- Subagents: Type errors in the auth services
- Owns: `frontend/mobile_client/app/auth/`, `frontend/mobile_client/src/screens/auth/`, `frontend/mobile_client/src/components/auth/`, `frontend/mobile_client/src/contexts/AuthContext.tsx`, `frontend/mobile_client/src/services/AuthService.ts`, `frontend/mobile_client/src/services/auth/`, `frontend/mobile_client/src/i18n/locales/en/auth.ts`, `frontend/mobile_client/e2e_test/web/auth/`

PROJECT: Ziririt (shown as "HeroJourney"), a journey sharing app. Expo / React Native app in frontend/mobile_client, using Firebase Auth directly; there is no backend in this path. First bring in the branches of parts 1 (mockups), 2 (data) and 3 (app base), and read their reports, claude.md and frontend/mobile_client_designs/rebuild/SPECS.md. Code style: early return, no else, blank line before if, no components inside components, explicit names, one responsibility per file. Look up current docs for Firebase Auth, @react-native-google-signin/google-signin v15 and expo-apple-authentication before changing calls to them.

GOAL: sign-in screens as in the mockups login, signup and forgot-password, and auth code that typechecks and works.

DO:
- Login, signup and forgot password with the common components, input checks next to the fields, show/hide password, right keyboard and autofill types, busy state, and messages a person understands for wrong password, email already used, weak password and no network. Forgot password always gives the same answer, so it does not reveal who has an account.
- Google and Apple buttons only where they can work: Apple only on iOS, Google only where its native module and client id exist, and only when their feature flags are on. Decide this in one place with a comment.
- After sign-in go to Home; when signed out go to login. No flash of the wrong screen. Today AuthContext shows native Alerts, which do nothing on web: use Toast or inline text.
- Fix the type errors in src/services/auth and AuthService.ts by using the right Firebase functions (for example linkWithCredential(user, credential), unlink(user, id), updateProfile(user, data), getAdditionalUserInfo(result)) and the current library names, not by casting to any. Keep the public methods of useAuth(), because other teams use user, signOut and updateUser.
- Do not log emails or tokens; AuthContext logs the email today.
- All text goes in src/i18n/locales/en/auth.ts. Use useTheme().

LIMITS: change only your listed paths. No new packages. If something outside them has a bug, report it with file and line; do not edit it, because five other teams are working at the same time. Use only the emulators with project demo-ziririt, never a live Firebase project or real accounts.

CHECK: start emulators, seed and web preview with the commands from parts 2 and 3. Playwright specs in e2e_test/web/auth: sign up makes an account and a profile document without a public email; log in; wrong password message; still signed in after reload; sign out through useAuth goes to login; reset request. Typecheck has no errors in your files. Take screenshots in light and dark and compare them with the mockups. Google and Apple sign-in cannot be tested in a browser: say so.

FINISH: push your branch. Report its name, what works, test results, what is untested and any problems in shared code.

## Part 10: Bring everything together and prove it works

- Team: integration
- Starts after parts: 4, 5, 6, 7, 8, 9
- Subagents: Compare every screen with its mockup in light and dark; Code review of the whole change, read-only; Security review of rules and data access, read-only
- Owns: `frontend/mobile_client/`, `frontend/mobile_client_designs/rebuild/`, `packages/shared-types/`, `packages/shared-api-controllers/`, `firestore.rules`, `firestore.indexes.json`, `scripts/firestore/`, `test/api-tests/`

PROJECT: Ziririt (shown as "HeroJourney"), a journey sharing app. Expo / React Native app in frontend/mobile_client, talking directly to Firestore. Nine teams rebuilt its UI, data access and rules on separate branches. Read all their reports and claude.md.

GOAL: one branch with the finished app, checked as a whole.

DO:
1. Start from feat/integration (it must contain commit 86b8cd0) and bring in the branches of parts 1 to 9. When two sides conflict, keep what both meant to do. Never undo work with git checkout, restore, reset or revert; fix forward by editing.
2. Fix the problems in shared code that the teams reported, at the source, and remove their workarounds.
3. Remove leftovers after checking that nothing imports them: the old static theme export, old service methods and aliases (getUserGoals, createGoal and similar), src/utils/postMapper.ts, journeyMapper.ts, enrichPosts.ts, unused card, feed and profile components, and placeholder routes. Let the shared cards import StepDetails and JourneySummary from @base/shared-types instead of their own identical types. Leave files that were already unused before this project and have nothing to do with it (for example src/services/monitoring and src/services/security): list them in the report.
4. Search for anything still fake: console.log handlers, empty onPress, fixed counts, placeholder pictures, 'Coming Soon', UI text outside src/i18n. Fix each one.
5. Add one Playwright spec for the whole story: sign up, create a journey, share a step with a photo, see it on Home and in the journey, a second user finds it, follows, likes, comments and relates, the first user sees the counts, the journey is made private and disappears for the second user, sign out.
6. Let the subagents review; confirm each finding yourself, then fix it.
7. Update frontend/mobile_client_requirements.md: tick only what you saw working, and correct the parts about Redux and backend services that no longer apply. Add the emulator and test commands to frontend/mobile_client/README.md.

LIMITS: do not change backend/. Never deploy, never use a live Firebase project, never merge into feat/integration or main; the user decides that.

CHECK, all on the final branch: typecheck without errors for mobile_client, shared-types and shared-api-controllers; lint; web export; iOS and Android bundles; Firestore rule and controller tests; every Playwright spec, run twice to find unstable ones. Confirm that backend services importing shared-types show no new type errors compared with feat/integration. Look at every screen in light and dark, also at 320 px width and with large text. Run independent checks at the same time where possible.

FINISH: push the branch and open a draft pull request into feat/integration with screenshots. Report plainly: what works, results of every check, what differs from the designs and why, and what could not be tested. End with the steps left for the user: 'pod install' and a new iOS build to try camera, Google and Apple sign-in on a device; run the backfill script on live data (dry run first); then deploy rules and indexes. Say in which order and why.
