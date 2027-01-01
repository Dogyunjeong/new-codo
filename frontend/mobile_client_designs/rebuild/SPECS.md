# HeroJourney mockups: specs

Open `index.html` in a browser. It shows every screen, switches each one between its states, and switches light and dark.
A screen also opens alone: `home.html?state=error&theme=dark`. Add `&full=1` to see its whole scroll length.

The mockups are drawn for 390x844. Widths are fluid in the app: 16px side margins, everything else stretches.

## Shared rules

### Tokens

All values are in the top part of `tokens.css`, with the same names the app theme uses. The mockups needed a few roles that the given palette does not have:

| Role | Light | Dark | Used for |
|---|---|---|---|
| `onPrimary` | `#FFFFFF` | `#111827` | Text and icons on `primary` |
| `feedBackground` | `surfaceMuted` | `background` | Page behind the feed cards |
| `card` | `background` | `surface` | Feed cards |
| `inset` | `surface` | `surfaceMuted` | Inspired-by quote inside a card |
| `insetBar` | `#D1D5DB` | `#4B5563` | Bar left of the quote, sheet handle |
| `sheet` | `background` | `surface` | Sheets and dialogs |
| `media` / `onMedia` | `#374151` / `#FFFFFF` | same | Photo placeholder |
| `danger` | `#B91C1C` | `#FCA5A5` | Field errors and delete actions only |
| `scrim` | `rgba(17,24,39,.5)` | `rgba(0,0,0,.6)` | Behind sheets and dialogs |

**Contrast step-ups.** `tertiaryText` fails WCAG AA for text (2.5:1 on white, 4.0:1 on the dark background), so text never uses it: placeholders, dates and inactive tabs use `secondaryText`. In light mode `secondaryText` on `surfaceMuted` is 4.4:1 and also fails, so text on pills, tags, badges and grey bands uses `primaryText`.

**Type** (Inter): logo and tab screen titles 20/28, pushed screen titles 18/24, section titles 16/24, body 14/20, captions 12/16, text inputs 16/22. Weight is 400 as in the PNGs; 500 for buttons, field labels and notice titles.

**Corners:** cards, buttons and photos 8, sheets and dialogs 16, pills round.

### Shared components

| Component | Class | Notes |
|---|---|---|
| Tab bar | `.tabbar` | 68px plus the safe area. Home, Discover, round + button (48px), My Journey, Profile. Only on the four tab screens. Label of +: `Add a step`. The current tab is announced as selected. |
| Tab screen header | `.header-root` | 52px, title left, at most one action right. |
| Pushed screen header | `.header` | 56px, back or close left, title centred, one action right. Label of the back button: `Back`. |
| Filter pills | `.pill` | 30px high in a row that takes touches over 44px. Role tab, selected state announced. |
| Tag, badge | `.tag`, `.badge` | Tag 24px, badge 20px. `Active` is on `surfaceMuted`, `Ongoing` on `border`, as in Profile.png. The word carries the meaning. |
| Buttons | `.btn` | At least 44px high, 48px when full width. Disabled buttons keep their label and are announced as disabled. |
| Sheet | `.sheet` | Slides up over a scrim. Closes by swiping down, tapping the scrim or Android back. A menu sheet has one icon and word per row and ends with Cancel. Focus moves into it and returns to the control that opened it. |
| Dialog | `.dialog` | Only for confirming something that loses data, or logging out. Cancel left, action right. |
| Toast | `.toast` | For an action that failed, or one whose result is not visible on the screen. Sits 16px above the tab bar, or 24px from the bottom on screens without one. Stays 5 seconds, announced politely, may carry one action. |
| Loading | `.sk` | Skeletons in the shape of the content, never a full screen spinner. The area is announced as `Loading`. No pulse when reduce motion is on. |
| Empty and error | `.notice` | Icon disc, title, one sentence, at most one button. |

### Behaviour that repeats

- **Lists** load more near their end, with one skeleton row; if that fails, the row becomes a `Try Again` button. Pull down to refresh.
- **Like, save and follow** change at once and change back with a toast if the server refuses.
- **Error text** is always `Couldn't load …`, `Check your connection and try again.`, `Try Again`.
- **Counts** are written in full up to 9,999 (`1,204`), then shortened (`12.4K`). A count of 1 uses the singular: `1 step`.
- **Times** are `Just now`, `5m ago`, `2h ago`, `1d ago` up to 6 days, then `June 4, 2025`.
- **Text size**: rows and buttons grow with the system text size; heights here are minimums.
- **Journey badge**: `Active` when the last step is under 14 days old, otherwise `Ongoing`. A journey without steps shows no badge.

### Step icon and heading

A step row on a profile or in a timeline has a 32px round icon and a heading.

| Moment | Icon (Font Awesome 6) | Heading when the step has no hashtag |
|---|---|---|
| Up Moment | `trophy` | `Up Moment` |
| Down Moment | `mountain` | `Down Moment` |
| None | `door-open` | `Step` |

With hashtags, the heading is the first one, split into words: `#CallToAdventure` is shown as `Call to Adventure`.

### Limits

Step 500 characters and 4 photos, comment 200, journey title 100, journey description 500, name 50, bio 150, username 3 to 30 letters, numbers or underscores, password at least 8. A counter appears where the limit is 150 or more.

### Where screens lead

| From | To |
|---|---|
| Card or step row | `step-detail` |
| Name or avatar | `profile-other`, or the Profile tab when it is you |
| Journey line or journey card | `journey-detail` |
| Relate | `new-step?state=inspired` |
| + in the tab bar, share bar on Home | `new-step` |
| Following or Followers count | `follow-list` |
| Gear on your profile | `settings` |
| Search field in Discover | `search-results?state=typing` |
| Signed out | `login`, which leads to `signup` and `forgot-password` |
| First sign-in with Google or Apple | `choose-username`, then Home |
| Blocked People in Settings | `blocked-people` |

### Report and Block

**Where.** The ⋮ menu on another person's step is the same everywhere (Home, step detail, their profile, their journey): Save, Share, Report Step, Block {name}, Cancel. Where the step row has its own save and share buttons the menu still shows all of them. Your own steps have neither Report nor Block. The ⋮ in the header of another person's profile has Block {name}, Cancel. Drawn as `home.html` states `menu`, `report`, `report-chosen`, `reported`, `block`, `blocked`, and `profile-other.html` states `menu`, `block`, `blocked`.

**Report.** Choose one reason; Send Report is off until then. On success the sheet changes to `reported`; on failure it stays open, keeps the reason and shows the toast. The reported step stays visible. Reporting the same step again ends in the same `reported` sheet.

**Block.** Always asks first. Then the dialog closes, follows are removed in both directions, and that person's steps leave every list on the screen. From their profile, the profile changes to `blocked`. From step detail or their journey, the app goes back to the previous screen. The toast shows in each case except on the profile. Unblocking does not bring the follows back.

**What a block hides.** Neither person sees the other's profile, journeys, steps or comments in feeds, profiles, Discover, search, follow lists or comments. A quote of a blocked person's step is left out of the card. If you blocked them, their profile shows `blocked`. If they blocked you, you get the normal `not-found` screens, so nothing says that you were blocked. The app does this hiding; the Firestore rules only refuse follows, likes and comments across a block, because they cannot filter lists.

| Where | Text | Data value |
|---|---|---|
| Report sheet | Report this step / What is wrong with it? {first name} won't know it was you. / Send Report, Cancel | |
| Reasons | Spam or scam | `spam` |
| | Bullying or hate | `bullying` |
| | Nudity or sexual content | `nudity` |
| | Violence or dangerous acts | `violence` |
| | Self-harm or suicide | `selfHarm` |
| | Something else | `other` |
| Reported | Thanks for telling us / We will look at this step. You can also block {first name}, so you won't see each other here. / Done, Block {name} | |
| Block dialog | Block {name}? / You won't see each other's profile, journeys, steps or comments, and you will no longer follow each other. {first name} won't be told. You can unblock people in Settings. / Cancel, Block | |
| Toasts | You blocked {name}; Couldn't send your report / Try Again; Couldn't block {name} / Try Again | |

**Accessibility.** Reasons are a radiogroup named by the sheet title. The report sheet takes focus on its title, the block dialog on Cancel; both give focus back to ⋮, or to the next step when that card is gone. Announce `Thanks for telling us` and `You blocked {name}`.

## Home (`home.html`)

**Layout.** Status bar 36, header 52 (title only). Everything below scrolls as one: share bar (avatar 40, field 44 high, + 40, gaps 8), feed pills (30 high in a 44 row, scroll sideways to the screen edge), cards 358 wide with 24 between them. Card: head 61 (avatar 32, name 14/20, `Category • time` 12/16, ⋮), body with 12 padding (text, photos, tags, 12 apart), journey line in a block at least 44 high, action row 44, inspired-by quote with 12 around it. Emma's step has no text, so its tags come first. Tab bar 68, fixed.

**States**

| `?state=` | Shows |
|---|---|
| `default` | Three steps, For You selected |
| `loading` | Share bar and pills stay, two skeleton cards |
| `empty` | For You with nothing to show, button to New Step |
| `empty-following` | Following selected, button to Discover |
| `error` | Notice with Try Again |
| `menu` | ⋮ sheet on another person's step: Save, Share, Report Step, Block, Cancel |
| `report`, `report-chosen` | Reasons, before and after choosing one |
| `reported` | Thanks, with Block as a second choice |
| `block` | Confirm dialog |
| `blocked` | Emma's step is gone, toast |

**Interactions**

| Control | Result |
|---|---|
| Share field, +, Add Step | New Step |
| Share bar avatar | Own profile |
| Feed pill | Loads that feed, scrolls the list to the top |
| Avatar or name | That person's profile |
| Text, photo, tags, comment count | Step detail |
| Photo strip | Scrolls sideways, a tap opens step detail |
| Journey line | Journey detail |
| Heart | Like or unlike at once; on failure it goes back and a toast shows |
| Relate | `new-step.html?state=inspired` with this step |
| Quote | Step detail of the inspiring step |
| ⋮ | `menu`. Save closes the sheet; a saved step reads `Remove from Saved`. Share opens the system share sheet. Report Step → `report`, Block → `block`, see Report and Block. Scrim or Cancel closes |
| Pull down / end of list | Refresh / next page |

**Text**

| Where | String |
|---|---|
| Field | Share your next step... |
| Card | {journey} • {n} steps; Relate; Inspired by @{username} |
| Empty | No steps here yet / Share your first step to get started. / Add Step |
| Empty Following | Your Following feed is empty / Steps from the people you follow show up here. / Go to Discover |
| Error | Couldn't load your feed / Check your connection and try again. / Try Again |
| Sheet | Save, Share, Report Step, Block {name}, Cancel |

**Accessibility.** Pills are a tablist named `Feed`. Icon controls: `Your profile`, `Add a step`, `More options for {name}'s step`, `Like, 243 likes` (pressed state), `42 comments`. The heart is filled when liked, so colour is not the only sign. The error is announced as an alert. The sheet takes focus and returns it to ⋮. Colour step-up: notice text uses primaryText because it sits on surfaceMuted; `Inspired by` uses primaryText in dark.

## Step detail (`step-detail.html`)

**Layout.** Header 56 (back, `Step`, ⋮). Scroll area with 16 side margins: author row 48, text 14/20, photo 192 (two or more: the 96 strip from Home), link row 44 if the step has a link (see `own-menu`), tags, journey line 44, action row 48, inspired-by quote, band 12, Comments. A comment has a 32 avatar and a 12 gap; a reply is indented 60 with a 24 avatar. Composer fixed at the bottom: avatar 32, field 44, Send.

**States**

| `?state=` | Shows |
|---|---|
| `default` | Alex's step with comments; your own comment has Delete |
| `reply` | Bar above the composer, the comment you answer is tinted |
| `delete-comment` | Confirm dialog |
| `own-menu` | Your own step (with a link row, no Save or Relate), sheet: Share, Delete, Cancel |
| `delete-step` | Confirm dialog |
| `no-comments` | Count 0 and a notice under Comments |
| `loading` | Skeleton of the step, no ⋮, no composer |
| `comments-error` | Step stays, notice under Comments |
| `error` | Notice, no ⋮, no composer |
| `not-found` | Notice, no ⋮, no composer |

The mockup scrolls to the end in the comment states so they are visible. In the app, `reply` scrolls the chosen comment above the keyboard.

**Interactions**

| Control | Result |
|---|---|
| ⋮ | Another person's step: the Home `menu` sheet. Your own: `own-menu` |
| Comment count | Scrolls to Comments |
| Bookmark | Saves or removes at once, filled when saved |
| Link row | Opens the link in the browser |
| Reply | `reply`, focus moves to the field and the keyboard opens; ✕ goes back to a normal comment and keeps the text |
| Send | Off while the field is empty or only spaces. Sending adds the comment (or reply, at the end of its thread). On failure: toast, text kept |
| Delete on a comment | `delete-comment`, then the comment leaves the list |
| Show More Comments | Loads the next page; hidden when there are no more |
| Delete in the sheet | `delete-step`, then back to where you came from, with the step gone there |
| Go to Home | Home |

**Text**

| Where | String |
|---|---|
| Meta line | {category} • {time} • Up Moment (or Down Moment; left out with no moment) |
| Comments | Comments; Reply; Delete; Show More Comments |
| Composer | Add a comment...; Send; Replying to @{username} |
| No comments | No comments yet / Be the first to say something kind. |
| Comments error | Couldn't load comments / Check your connection and try again. / Try Again |
| Error | Couldn't load this step / Check your connection and try again. / Try Again |
| Not found | This step isn't available / It was deleted or is private. / Go to Home |
| Delete step | Delete this step? / The step, its photos and its comments will be gone for good. / Cancel, Delete |
| Delete comment | Delete this comment? / Your comment will be gone for good. / Cancel, Delete |
| Toasts | Couldn't send your comment; Couldn't delete your comment; Couldn't delete this step |

**Accessibility.** Labels: `Back`, `Step options`, `Save` (pressed state), `Share`, `Cancel reply`, `Reply to {name}`, `Delete your comment`. Dialogs take focus on Cancel and return it to the control that opened them. Announce `Replying to @{username}`, a sent comment and a deleted comment. Delete uses danger plus the word.

## New step (`new-step.html`)

**Layout.** Header 56 (✕, title, Share 36 high with a 44 touch area; the right column is 96 wide so the title does not move when the button says Sharing…). Scroll area: journey selector 60 joined to the header, text area 208 (16/24; once something is attached it shrinks to its text), photos 96 with a remove button, link row 44, tools 48x48 (camera, link, photos) with the counter on the right, two moment tiles 108 high, inspiration row 44 or quote, reminder.

**States**

| `?state=` | Shows |
|---|---|
| `default` | Empty, Share off |
| `filled` | Text, counter, two photos, link, Up Moment, inspiration, Share on |
| `inspired` | Opened through Relate: inspiration filled in, Share off until there is text or a photo |
| `journey-picker` | Sheet with journeys, badge, tick on the chosen one, New Journey |
| `inspiration-picker` | Sheet 720 high with search and Saved Steps |
| `inspiration-empty` | Same sheet, nothing saved, no search yet |
| `no-journey` | Selector becomes a link to the journey form, Share off |
| `link` | Dialog with one field, Add off until the link is valid |
| `sharing` | Button says Sharing…, every control is locked |
| `error` | Toast 24 from the bottom, all content kept |
| `discard` | Confirm dialog |

**Interactions**

| Control | Result |
|---|---|
| ✕ or system back | Closes; with text, photos or a link it asks first (`discard`) |
| Share | `sharing`, then closes to where you came from, with the new step at the top |
| Journey selector | `journey-picker`; a tap on a journey chooses it and closes. Starts on the journey with the newest step |
| New Journey, Create your first journey | Journey form; returns here with the new journey chosen and the text kept |
| Camera / photos | System camera / system picker, up to what is left of 4. Both off at 4 photos |
| Link tool | `link`; with a link already there it opens filled in and replaces it |
| Moment tile | Chooses it; a tap on the chosen one clears it |
| Add inspiring step | `inspiration-picker`. Typing replaces Saved Steps with results; a tap on a step chooses it and closes |
| ✕ on photo, link, inspiration | Removes it at once |
| Try Again | Shares again |

**Text**

| Where | String |
|---|---|
| Header | New Journey Step; Share; Sharing… |
| Selector | {journey} / {category} journey |
| No journey | Create your first journey / Every step belongs to a journey |
| Text area | What step would you add?; {n}/500 (shown once there is text) |
| Moments | How are you feeling about this step?; Up Moment / Victory & Progress; Down Moment / Challenge & Setback |
| Inspiration | What inspired this step?; Add inspiring step; Inspired by @{username} |
| Reminder | Remember: Every hero faces ups and downs. Your authentic sharing - victories and struggles alike - lights the path for others on their journey. |
| Journey sheet | Choose a Journey; {category} • {n} steps; New Journey |
| Inspiration sheet | Add Inspiring Step; Search steps; Saved Steps |
| Nothing saved | No saved steps yet / Steps you save show up here. You can also search for one. |
| No results | No steps found / Try another word. |
| Search error | Couldn't load steps / Check your connection and try again. / Try Again |
| Link | Add a Link; Link; https://; Cancel, Add; field error: Enter a full link, like https://example.com |
| Toast | Couldn't share your step; Try Again |
| Discard | Discard this step? / Your text, photos and link will be lost. / Keep Editing, Discard |

The discard sentence names only what is there, for example `Your text will be lost.`

**Accessibility.** Labels: `Close`, `Journey: {title}. Change`, `Take a photo`, `Add a link`, `Choose photos`, `Remove photo 1`, `Remove link`, `Remove inspiration`, `{n} of 500 characters`. Moments and journeys are radio groups; the chosen moment has a 2px primary outline, the chosen journey a tick. The emoji are hidden from screen readers. Announce `Sharing…`, the toast, and the counter only from 450 characters. Colour step-up: the text area placeholder uses secondaryText (the PNG grey fails contrast).

## Profile, own (`profile-own.html`)
**Layout** One scroll, no title bar.
1. Intro, padding 24/16/16: avatar 80, 16 gap, name 18/24 over username 14/20; `Edit` 30 high; gear 16. Bio 14/20, 24 below the avatar. Stats 16 below: number 16/24 over label 12/16, centred, 24 apart, order Steps, Following, Followers. Tags 16 below.
2. Band 12. Section title 16/24 with `View All` on the right. Journey cards 200 wide, 16 apart, scroll sideways inside the 16 page padding: photo 192, then padding 12/12/16 with title 14/20 (2 lines) and badge, description 12/16 (2 lines), start date and step count.
3. Band 12. Tab row 46, sticks to the top of the scroll area, below the status bar.
4. Step rows, 20 above the first, 12 between: 32 round icon, heading 14/20 over date 12/16, ⋮; journey line 12/16 in a 44 high touch area; text 14/20; 8 gap; photo 192 (or strip of 96 tiles); extra hashtags as pills; actions 44 high (like, comments on the left, save, share on the right).
5. Saved rows: 32 avatar, name, `Category • time`; text, photo, hashtags; journey line with step count; same actions, bookmark filled.
6. Related rows: Jamie's own step rows with the inspired-by quote under the actions.

**States**
- `default`: top of the profile, My Steps selected. Use `?full=1` for the whole scroll.
- `scrolled`: tabs stuck, My Steps. `saved`, `related`, `empty-saved`, `empty-related` are drawn in the same scrolled position; the intro and journeys are still above them in the app.
- `loading`: skeleton of intro, two journey cards and one step; tab bar usable.
- `empty`: new user. `Add a Bio` where the bio goes, zeros, no tags, no `View All`, a notice for journeys and one for steps.
- `error`: gear stays (so logging out still works), notice, tab bar.

**Interactions**
- Edit, Add a Bio → edit-profile. Gear → settings. Following / Followers → follow-list on that tab. Steps count is not a control.
- View All → my-journeys. Journey card, journey line → journey-detail.
- Tab tap → switches the list; if the tabs are stuck the new list starts at its top, otherwise the scroll position stays.
- Text or photo → step-detail. Comments → step-detail. Heart and bookmark toggle at once and roll back with a toast on failure. Removing a bookmark in Saved takes the row out on the next refresh, not under the finger.
- ⋮ → Share, Delete on own steps; Save, Share on saved rows (same menu as Home). Share → system share sheet.
- Name or avatar on a saved row → profile-other. Quote → step-detail of the inspiring step.
- Pull to refresh reloads the profile and the open tab. Lists load more near the end.

**Text**
| Where | String |
|---|---|
| Buttons | Edit, Add a Bio, View All, New Journey, Add Step, Find Steps, Go to Home, Try Again |
| Stats | Steps, Following, Followers |
| Section | {first name}'s Journey |
| Tabs | My Steps, Saved, Related |
| Quote | Inspired by @{username} |
| No journeys | No journeys yet / A journey holds the steps you take toward something that matters to you. |
| No steps | No steps yet / Your steps will show here, newest first. |
| No saved | Nothing saved yet / Tap the bookmark on a step to keep it here. Only you can see what you save. |
| No related | No related steps yet / When a step speaks to you, tap Relate and share your own. It will show here with the step that inspired it. |
| Error | Couldn't load your profile / Check your connection and try again. |

**Accessibility** Name is the h1, section and notice titles h2, step and journey titles h3. Labels: `Edit profile`, `Settings`, `View all journeys`, `Like, 87 likes` (pressed), `Comments, 14`, `Save`/`Saved` (pressed), `Share`, `More options for {heading}, {date}`. Tabs are a tablist, each list its tabpanel. Step text is primaryText, darker than the PNG's grey.

## Profile, other person (`profile-other.html`)
**Layout** Pushed header 56 with back and `@username`. Then as the own profile, with `Follow` (filled) or `Following` (outlined), 30 high, in place of Edit and gear. `{first name}'s Journey` without View All, band, `{first name}'s Steps` title, step rows. No tabs, no tab bar.

**States** `default` not following. `following` button `Following`, Followers one higher. `unfollow` confirm sheet over it. `loading`. `empty` no bio, no journeys, no steps: one notice. `error`. `not-found` header title `Profile`, no retry. `menu` sheet. `block` dialog. `blocked` avatar, one notice and Unblock, no ⋮, no stats, journeys or steps.

**Interactions** Back → previous screen. Follow → `Following` at once, count +1, rolls back with toast `Couldn't follow @{username}`. Following → sheet; Unfollow → `Follow`, count -1; Cancel, scrim tap or swipe down closes it. Following / Followers → follow-list of that person. Step rows as above; ⋮ → the step menu of Home. Opening your own username leads to the Profile tab. ⋮ in the header → `menu`, Block → `block`, then `blocked`, where Unblock works at once and shows the profile as `default`. See Report and Block.

**Text**
| Where | String |
|---|---|
| Button | Follow, Following |
| Sheet | Unfollow @emmachen? / Emma's new steps will no longer show in your Following tab. You can follow again at any time. / Unfollow, Cancel |
| Empty | No steps yet / When Emma shares a journey or a step, it will show here. |
| Error | Couldn't load this profile / Check your connection and try again. / Try Again |
| Menu | Block {name}, Cancel |
| Blocked | You blocked {name} / You don't see each other's profile, journeys, steps or comments. {first name} hasn't been told. / Unblock |
| Not found | This profile isn't available / The account may have been deleted, or the username may have changed. / Go to Home |

**Accessibility** The ⋮ is `Options for Emma Chen`. Button labels `Follow Emma Chen` and `Following Emma Chen. Unfollow`. Announce `Following Emma Chen` / `Unfollowed Emma Chen`. The sheet takes focus on its title and returns it to the button.

## Edit Profile (`edit-profile.html`)
**Layout** Header with ✕ and `Save`. Photo 80 centred with a 32 camera disc, 24 above and below. Fields 20 apart: Name, Username with help line, Bio (grows with its text, counter on the label line), Tags (count on the label line, pills with ✕, input 48 with `Add`).

**States** `default`. `photo` sheet. `invalid` username taken, bio over the limit, Save off. `saving` Save reads `Saving…`, fields locked. `error` toast, everything typed is kept. `discard` dialog.

**Interactions**
- Photo → sheet; the chosen photo shows right away and uploads with Save. Remove Photo only shows when there is a photo. No permission → system prompt, then a toast that points to phone settings.
- Username availability is checked when typing pauses and again on Save. Bio accepts more than 150 characters so nothing pasted is lost; Save stays off until it fits.
- Add or the keyboard's return key adds a tag; ✕ removes it. At 5 tags the input and Add are off. Duplicates (ignoring case) are not added twice.
- Save → back to the profile. With no changes it just closes. ✕ or system back with changes → discard dialog, without changes it closes.

**Text**
| Where | String |
|---|---|
| Labels | Name, Username, Bio, Tags; placeholder Add an interest; button Add |
| Help | 3 to 30 letters, numbers or underscores |
| Sheet | Take Photo, Choose from Gallery, Remove Photo, Cancel |
| Errors | Enter your name. / That username is taken. Try another one. / Use 3 to 30 letters, numbers or underscores. / Your bio is {n} characters too long. |
| Toast | Couldn't save your changes / Try Again; You can allow photo access in your phone's settings |
| Dialog | Discard changes? / Your profile will stay as it was before. / Keep Editing, Discard |

**Accessibility** `Close`, `Change photo`, `Remove {tag}`, counter read as `115 of 150 characters`. Errors are tied to their input and announced. A failed Save moves focus to the first wrong field.

## Following and Followers (`follow-list.html`)
**Layout** Header with back and `@username`. Tabs 46 with counts. Rows 64: avatar 40, name 14/20 over username 12/16, button 88 x 30. A skeleton row at the end while more load.

**States** `default` Following. `followers`. `loading` eight skeleton rows, tabs stay. `empty-following`, `empty-followers`. `error` tabs stay.

**Interactions** Row → profile-other. Follow → `Following` at once. Following → the unfollow sheet of profile-other; the row stays until refresh so it can be undone. Used for any person: on someone else's list the header shows their username, your own row has no button, and the empty texts are `Not following anyone yet` and `No followers yet` without a second line or button.

**Text**
| Where | String |
|---|---|
| Tabs | Following {n}, Followers {n} |
| Empty following | Not following anyone yet / Follow people whose steps speak to you. Their new steps show in your Following tab. / Find People |
| Empty followers | No followers yet / When someone follows you, you will see them here. |
| Error | Couldn't load this list / Check your connection and try again. / Try Again |

**Accessibility** Tablist; button labels carry the name (`Follow Sam Rivera`). The loading-more row is hidden from screen readers.

## Settings (`settings.html`)
**Layout** Pushed header. Rows 56, groups with 8 above and below, bands 12 between: Edit Profile, Appearance (value, chevron) | Account: Email (value), Change Password (second line), Blocked People (chevron) | Log Out, Delete Account in danger colour.

**States** `default`. `appearance` sheet with three radio rows. `password-sent` toast. `logout` dialog. `delete` dialog.

**Interactions** Edit Profile → edit-profile. Appearance → sheet; a choice applies at once, closes the sheet and is kept on the device. Email is not a control. Blocked People → blocked-people. Change Password → sends the email, then the toast (the link opens the same web page as in Forgot Password); hidden for accounts that only sign in with Google or Apple. Log Out → login. Delete → deletes, then login; if the sign-in is too old, ask to log in again first. Dialog buttons read `Logging Out…` / `Deleting…` while working.

**Text**
| Where | String |
|---|---|
| Rows | Edit Profile, Appearance, Email, Change Password / We'll email you a link to set a new one, Blocked People, Log Out, Delete Account |
| Appearance | System / Matches your phone, Light, Dark |
| Toasts | We sent a reset link to {email}; Couldn't send the email / Try Again; Couldn't delete your account / Try Again |
| Log out | Log out? / You can log back in at any time. Your journeys and steps stay as they are. / Cancel, Log Out |
| Delete | Delete your account? / Your profile, {n} journeys, {n} steps, photos, comments and saved steps will be deleted for good. This can't be undone. / Cancel, Delete |

**Accessibility** Radiogroup named `Appearance`. Dialogs are alertdialog, focus starts on Cancel. Toasts are announced.

## Blocked People (`blocked-people.html`)
**Layout** Pushed header with back. One line of explanation, then rows 64: avatar 40, name over username, Unblock 88 x 30. Newest block first. The whole list loads at once, without pages.

**States** `default`. `unblock` dialog. `unblocked` the row is gone, toast. `loading` skeleton rows. `empty`. `error`.

**Interactions** Back → settings. The row itself is not a control. Unblock → dialog; Unblock there removes the row at once, and on failure the row comes back with a toast. After the last row goes, `empty` shows.

**Text**
| Where | String |
|---|---|
| Top | You and the people you block don't see each other's profile, journeys, steps or comments. |
| Dialog | Unblock {name}? / You can see each other's profile, journeys, steps and comments again. You won't be following each other. / Cancel, Unblock |
| Toasts | You unblocked {name}; Couldn't unblock {name} / Try Again |
| Empty | You haven't blocked anyone / To block someone, open their profile and tap the menu at the top. |
| Error | Couldn't load this list / Check your connection and try again. / Try Again |

**Accessibility** Button labels carry the name (`Unblock Mike Torres`). The dialog starts on Cancel; after unblocking, focus goes to the next row, or to the title when the list is empty.

## My Journey (`my-journeys.html`)
**Layout**: root header 52px with title and a secondary New Journey button (32px high, 44px touch). List with 16px padding and gaps. Card: 160px cover, then a 12px padded body with 8px gaps: title 16/24 + lock + badge, description 12/16, last step date and step count. Card fill `surface`, 1px `border`, 8px corners. Tab bar.
**States**: `default` three journeys, the third private with no steps (category icon as cover, no badge) · `loading` three card skeletons · `empty` notice, header button hidden · `error` notice with Try Again.
**Interactions**: card → journey-detail · New Journey → journey-form · pull down → refresh · journeys with the newest step first, those without steps by creation date.

| Where | Text |
|---|---|
| Header | My Journey / New Journey |
| Card foot | Last step June 4, 2025 / 12 steps; or No steps yet |
| Empty | No journeys yet / A journey holds your steps, the good days and the hard ones. Start one and add to it as you go. / New Journey |
| Error | Couldn't load your journeys |

**Accessibility**: each card is one link; read title, Private, badge, description, date, count. The lock is an image named `Private`.

## Journey (`journey-detail.html`)
**Layout**: pushed header 56px. Full-width cover 192px. Title 18/24 + badge, a caption line (category, start date, count), description 14/20, owner row (40px avatar), 12px band. Timeline: 32px icon, 12px gap, 314px content, a 2px `border` line behind the icons. One photo 192px high, two or more as 96px tiles. Own journeys have a fixed footer with Add Step (48px).
**States**: `default` own · `other` someone else's: Share in the header, Follow in the owner row, no footer · `menu` sheet · `delete` dialog · `no-steps` notice with Add Step instead of the footer, here a private journey (Private badge) · `loading` · `error` · `not-found` private or deleted. The skeleton row at the end of the timeline is the next page loading on scroll; it is gone after the first step.
**Interactions**: ⋮ in header → `?state=menu` · Edit Journey → journey-form `?state=edit` · Delete Journey → `?state=delete`; Delete → back to My Journey, on failure a toast · Share → system share sheet, left out for a private journey · owner row → profile-own or profile-other · Follow ↔ Following at once, undone with a toast on failure · step heading, text, photo or comments → step-detail · heart → like · step ⋮ → the step menu used on Home · Add Step → new-step with this journey chosen.

| Where | Text |
|---|---|
| Header | Journey |
| Caption line | Career • Started May 12, 2025 • 12 steps |
| Section | Steps |
| Menu | Edit Journey / Share / Delete Journey / Cancel |
| Delete | Delete this journey? / {title} and its 12 steps will be deleted, along with their photos, likes and comments. This can't be undone. / Cancel / Delete. No steps: {title} will be deleted. This can't be undone. |
| Delete failed (toast, not drawn) | Couldn't delete your journey / Try Again |
| No steps, own | No steps yet / Start small. A line or a photo will do. / Add Step |
| No steps, other (not drawn) | No steps yet / Steps will show here when {name} adds one. |
| Error | Couldn't load this journey |
| Not found | This journey isn't available / It may be private, or it may have been deleted. / Go to Home |

**Accessibility**: labels `Back`, `More for this journey`, `Share this journey`, `More for {heading}, {date}`, `Like, 87 likes` (pressed state), `14 comments`, `Follow Emma Chen`. The timeline is an ordered list; moment icons are decoration, so add Up Moment or Down Moment to the heading's label when the heading is a hashtag. Sheet and dialog trap focus and give it back to ⋮; the sheet closes on scrim tap, swipe down and the back or escape gesture. Focus in the delete dialog starts on Cancel.

## New Journey, Edit Journey (`journey-form.html`)
**Layout**: header with Close, title, 36px Create or Save button. Fields 24px apart: Title (48px), Description (4 lines, counter on the label line), Category pills wrapping with 16px between rows so 44px touch areas stay apart, two Public and Private cards side by side with a 12px gap, cover tip. The form scrolls above the keyboard.
**States**: `default` create, button disabled until there is a title and a category · `filled` · `edit` · `invalid` · `saving` fields locked · `error` toast · `discard` dialog.
**Interactions**: Close → `?state=discard` when something changed, otherwise back · Create → the new journey's journey-detail `?state=no-steps` · Save → back to the journey, disabled until something changes · one category at a time · Public is preselected. Errors show when a field loses focus or passes its limit, and leave as soon as it is right. Typing or pasting over a limit is kept, not cut.

| Where | Text |
|---|---|
| Title | Title / Name your journey |
| Description | Description / What is this journey about? / 52/500 |
| Category | Category |
| Visibility | Who can see it / Public, Anyone can see it / Private, Only you can see it |
| Tip | The cover is always the newest photo from your steps, so there is nothing to upload here. |
| Buttons | Create, Creating… / Save, Saving… |
| Field errors | Give your journey a title. / Use 100 characters or fewer. (title) / Use 500 characters or fewer. (description) |
| Toast | Couldn't create your journey, or Couldn't save your journey / Try Again |
| Discard | Discard this journey? or Discard your changes? / What you've written here will be lost. / Keep Editing / Discard |

**Accessibility**: categories and visibility are radio groups with arrow keys. Errors are tied to their field with `aria-describedby`. Announce the counter only near the limit (from 450) and over it. The toast is an alert.

## Discover (`discover.html`)
**Layout**: root header, search field 44px, category pills; these stay in place while the rest scrolls. Journeys to Explore: sideways row of 240px cards with 144px cover, title, category and badge, description (2 lines), owner and count. People to Follow: 56px rows. Recent Steps: avatar row and 2 lines of text. 12px bands between sections. Tab bar.
**States**: `default` All · `category` every section filtered to it · `loading` · `empty` the chosen category has nothing · `error`. A section with nothing in it is left out.
**Interactions**: search field → search-results `?state=typing` · pill → filters in place, scrolls itself into view · journey card → journey-detail `?state=other` · person → profile-other · Follow ↔ Following, the row stays until the next refresh · step → step-detail. Own content and people already followed are left out.

| Where | Text |
|---|---|
| Search | Search journeys, people, steps |
| Pills | All, then the eight categories |
| Sections | Journeys to Explore / People to Follow / Recent Steps |
| Person line | @career_coach_mike • Career (category of the newest public journey) |
| Empty | Nothing in Health yet / No one has shared a public journey here. Yours could be the first. / New Journey |
| Error | Couldn't load Discover |

**Accessibility**: section titles are headings. Pills are toggle buttons (`aria-pressed`) in a group named Category. Announce when a filter has loaded.

## Search (`search-results.html`)
**Layout**: 56px bar with a focused 44px field, clear button and Cancel; tabs 46px; results. Journey row 80px with 64px cover, title (2 lines), owner and count, badge. People and step rows as on Discover.
**States**: `default` Journeys · `people` · `steps` · `typing` nothing typed, hint and no tabs · `loading` · `empty` names the query and tab · `error`.
**Interactions**: results load 300ms after typing stops, or on the keyboard's Search key · clear → `?state=typing`, keeps focus · Cancel → Discover · tabs keep the query. The field starts focused with the keyboard open. Own journeys, steps and profile can appear, without a Follow button.

| Where | Text |
|---|---|
| Field | Journeys, people, steps / Cancel |
| Tabs | Journeys / People / Steps |
| Own row | @jamiewilson • You |
| Hint | Search HeroJourney / Look for a journey, a person or a step. Try a word like burnout, or a name. |
| Empty | No journeys for “skydiving” (No people for, No steps for) / Check the spelling, try another word, or look under People or Steps. (names the other two tabs) |
| Error | Couldn't load results |

**Accessibility**: labels `Search`, `Clear search`. The field's focus shows as a `primary` border. Tabs are a tablist. Announce the result count or the empty title politely.

## Log In (`login.html`)
**Layout**: 24px sides, no header. Name 28/36 and tagline, fields 16px apart, Forgot password? on the right, Log In 48px, OR line, two 48px buttons, Sign Up line at the bottom. A message box sits above the fields. Scrolls when the keyboard is open.
**States**: `default` · `invalid` · `wrong` · `loading` all buttons off · `offline`.
**Interactions**: Log In → Home; the button is always on, empty fields give `invalid` · eye → shows or hides the password · Forgot password? → forgot-password with the typed email · Google and Apple → system sign-in; closing it does nothing; the first time with an account → choose-username, otherwise Home · Sign Up → signup.

| Where | Text |
|---|---|
| Top | HeroJourney / Every step matters |
| Fields | Email, you@example.com / Password |
| Buttons | Forgot password? / Log In / Logging in… / Continue with Google / Continue with Apple |
| Bottom | New here? Sign Up |
| Field errors | Enter a full email address, like you@example.com. / Enter your password. |
| Wrong | Wrong email or password. Check both and try again. |
| Offline | You're offline. Connect to the internet to log in. |
| Google or Apple failed (same box, not drawn) | Couldn't continue with Google. Try again. |

**Accessibility**: `Show password` or `Hide password` on the eye. The message box is an alert. After `invalid`, focus goes to the first wrong field. Autofill hints: email, current-password.

## Sign Up (`signup.html`)
**Layout**: as Log In with less space on top, four fields, Google and Apple side by side, one line about terms under them. Every state fits 844px; it scrolls when the keyboard is open.
**States**: `default` · `invalid` · `taken` · `loading` · `offline`.
**Interactions**: Sign Up → Home, with the username typed here · Google and Apple as on Log In · Terms and Privacy Policy → the web page of each, in the in-app browser · Log in instead → login with the typed email · Log In → login. A field is checked when it loses focus; username and email in use are checked on Sign Up.

| Where | Text |
|---|---|
| Fields | Name / Username / Email / Password, At least 8 characters |
| Buttons | Sign Up / Creating account… / Google / Apple |
| Terms | By signing up you agree to our Terms and Privacy Policy |
| Bottom | Already have an account? Log In |
| Field errors | Enter your name. / Use 3 to 30 letters, numbers or underscores. / Enter a full email address, like you@example.com. / Use at least 8 characters. |
| Email in use | This email already has an account. Log in instead |
| Username in use (not drawn) | This username is taken. Try another. |
| Offline | You're offline. Connect to the internet to sign up. |

**Accessibility**: Google and Apple are labelled `Continue with Google` and `Continue with Apple`. Autofill hints: name, username, email, new-password. Rest as Log In.

The Terms and Privacy Policy pages do not exist yet. Keep both addresses in one config file; the owner has to provide them before release.

## Choose Username (`choose-username.html`)
Shows once, after a first sign-in with Google or Apple, when the profile has `isUsernameChosen: false`. Someone who signs up by email typed a username already, which is saved with `chooseUsername`, so they do not see it. Only if that save fails after the account exists does this screen show, in `own`, with the typed name.

**Layout**: no header and no back button. Title 28/36 and one line, a box with three word blocks 48 high and the finished username under them, Shuffle and Type My Own side by side. At the bottom Use This Username 48, a hint and the terms line, because people who come through Log In have not seen it.
**States**: `default` a name is ready · `shuffled` another one · `loading` skeleton blocks, buttons off · `own` a field in place of the blocks · `invalid` · `taken` · `saving` all off · `error` message box, name kept.
**The name**: three short English words joined with underscores, like `brave_little_comet`, at most 30 characters. It is made from word lists that hold only friendly words, never from the person's name or email. Only a free name is shown.
**Interactions**: Shuffle → a new combination; the blocks swap one after another, 80ms apart, or at once when reduce motion is on · Type My Own → `own` with the shown name in the field and the keyboard open · Back to Suggestions → the last suggestion · Use This Username → saves, then Home. If the name was taken in the meantime, a suggestion is replaced with a new one and the message box says so; a typed name gives `taken`. · Closing the app keeps the screen waiting for the next start. Android back leaves the app. · If making a name fails, `own` opens with an empty field.

| Where | Text |
|---|---|
| Title | Your username |
| Line | We made one for you. Keep it, shuffle for another, or type your own. |
| Line in `own` | This is how people find you and mention you. |
| Buttons | Shuffle / Type My Own / Back to Suggestions / Use This Username / Saving… |
| Field | Username / 3 to 30 letters, numbers or underscores |
| Errors | Use 3 to 30 letters, numbers or underscores. / This username is taken. Try another. / Couldn't save your username. Check your connection and try again. |
| Reserved name, like admin (not drawn) | This username can't be used. Try another. |
| Suggestion just taken (box, not drawn) | Someone just took that one. Here is another. |
| Bottom | You can change it later in Edit Profile. / By signing up you agree to our Terms and Privacy Policy |

**Accessibility**: the blocks are decoration; the line under them is read as `Suggested username: @brave_little_comet` and announced after each shuffle. Field errors are tied to the field.

## Forgot Password (`forgot-password.html`)
**Layout**: pushed header, 24px padding, one line of help, email field, 48px button.
**States**: `default` · `invalid` · `loading` · `sent` the same whether or not the account exists · `error` message box, email kept.
**Interactions**: Send Reset Link → `?state=sent` · Resend Link → sends again, then a toast; off for 30 seconds after each send · Back to Log In and the back button → login.

| Where | Text |
|---|---|
| Help | Enter the email you signed up with. We'll send you a link to set a new password. |
| Buttons | Send Reset Link / Sending… / Back to Log In / Resend Link |
| Field error | Enter a full email address, like you@example.com. |
| Sent | Check your email / If jamie@example.com has an account, a reset link is on its way. It can take a few minutes, and it may land in spam. |
| Resent (toast, not drawn) | Link sent again. |
| Error | Couldn't send the link. Check your connection and try again. |

**The link in the email** opens the ready-made Firebase web page, where the new password is set. The app has no screen for it and does not handle the link. Afterwards the person goes back to the app and logs in with the new password.

**Accessibility**: the sent message is a status region and takes focus. The error box is an alert.

## Choices the sources did not settle

- `danger`, `feedBackground`, `card`, `inset`, `insetBar`, `media`, `sheet` and `scrim` are added to the palette (values under Tokens).
- A step's heading comes from its first hashtag, its icon from the moment. New Step has no field for the words Breakthrough, Challenge or Threshold that Profile.png shows.
- Hashtags typed in the text become the tag pills. There is no separate tag field.
- An inspiration is always a step. `Add New Step.png` says `Add inspiring post or journey`.
- Several photos show as a strip of small tiles, one photo at full width. A step may have photos and no text, like Emma's in Home.png.
- A journey's cover is its newest step photo, with a category icon when there is none.
- A journey has one category, chosen when it is created; the feed and Discover filter on it.
- Save sits on step rows in the profile and on the step screen, and in the ⋮ menu on Home, whose cards have no bookmark in the PNG.
- A shared step cannot be edited, only deleted.
- Only the four tab screens show the tab bar.
- Every ⋮ menu is a bottom sheet that ends with Cancel; every confirmation is a centred dialog, except unfollow.
- Error notices use one icon, `triangle-exclamation`.
- Home: the share bar and pills scroll away with the feed; only the header stays.
- Home: the quote has 12 under it on every card (in the PNG it touches the edge on two of three).
- Menu sheets end with a Cancel row.
- Step detail: the moment is named in the meta line.
- Step detail: your own step has no Save and no Relate.
- Comments: Delete is a text button beside Reply, not a ⋮.
- Comments: only top-level comments have Reply; deleting a comment also removes its replies (the dialog then says `Your comment and its replies will be gone for good.`).
- Comments: oldest first, more through a button instead of endless scroll.
- Destructive dialog buttons are outlined with red text, not filled red.
- New step: the status bar is added (the PNG has none), so the header is 56 instead of 68.
- New step: the counter sits at the right of the tools and shows only once there is text.
- New step: the moment emoji stay as in the PNG, though the profile uses icons.
- New step: the link opens in a dialog; one link per step.
- New step: an inspiration or moment alone does not trigger the discard question.
- The PNG leaves 44px empty between a step's heading and its text; the journey line sits there, so every other position still matches.
- Related = your own steps that were inspired by someone else's step.
- Save and share icons are 44px apart (21px in the PNG) and Edit sits 4px further left, so touch areas don't overlap.
- "completed" in the PNG's first step became "finished"; the heading keeps the PNG's "{name}'s Journey" even with several journeys.
- The date on a journey card is its start date, in the short month of the PNG (`Jan 15, 2025`); steps use the full month.
- View All only on your own profile; another person's card strip simply holds all their public journeys.
- Follow is filled, Following outlined; unfollowing always asks first, following doesn't.
- Unfollow button is primary, not danger, since it can be undone.
- Up to 5 tags of up to 30 characters.
- Save is always on unless something is invalid or saving.
- Changing appearance is a sheet, not a separate screen.
- Deleting an account needs one confirm, no typed word.
- A journey with no steps has no Active or Ongoing badge. Its journey page shows Private there when it is private.
- A third sample journey, Learning to Paint Again (Creativity, private, 0 steps), shows the lock and the no-photo cover without changing the 24 steps.
- My Journey cards show the last step date; the journey page shows the start date.
- Someone else's journey has Share in the header instead of ⋮, and a Follow button by the owner, since only people can be followed.
- Steps in the timeline keep the ⋮ from Profile, for Save, Share and Delete.
- The timeline loads more on scroll, without a button.
- The section on Discover is called Journeys to Explore.
- Discover pills start with All.
- Create sits in the header, like Share on the new step screen.
- Only the description has a counter. The title shows an error past 100.
- Text over a limit is kept and marked, not cut.
- Form problems that concern the whole form show in a box above the fields; toasts are for journeys.
- Log In and Sign Up are never disabled for empty fields; Create is, as the new step screen does.
- Sign Up puts Google and Apple side by side to fit 844px.
- Report has six fixed reasons and no text field; Block and Unblock ask first with a dialog. Block is not in the danger colour, since it can be undone.
- Comments have no Report. A person who comments can be blocked from their profile.
- The username screen shows words as blocks, but a single block cannot be swapped alone; Shuffle changes all three.
- The terms line also shows on the username screen.

## Decided by the product owner (2026-12-27)

- Report a step and block a person come before release.
- Sign Up says `By signing up you agree to our Terms and Privacy Policy`. **Still needed from the owner: the two pages.**
- After a first Google or Apple sign-in, a short extra screen shows a creative username made from word blocks.
- The password reset link opens the ready-made Firebase web page.
