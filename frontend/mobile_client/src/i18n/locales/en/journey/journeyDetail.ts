export const journeyDetail = {
  screenTitle: 'Journey',
  startedOn: 'Started {{date}}',
  stepsTitle: 'Steps',
  addStep: 'Add Step',
  onlyYouCanSee: 'Only you can see this journey',
  /** Below the last step of someone else's journey, also on the page of that step */
  whereTheyAreNow: 'This is where {{name}} is now.',
  whereTheyAreNowWithoutName: 'This is where they are now.',
  /** Folded steps: "7 more steps over 12 days". `duration` is one of the texts below it. */
  foldedSteps: {
    moreSteps_one: '{{count}} more step over {{duration}}',
    moreSteps_other: '{{count}} more steps over {{duration}}',
    moreStepsOnOneDay_one: '{{count}} more step',
    moreStepsOnOneDay_other: '{{count}} more steps on one day',
    duration: {
      days_one: '{{count}} day',
      days_other: '{{count}} days',
      weeks_one: '{{count}} week',
      weeks_other: '{{count}} weeks',
      months_one: '{{count}} month',
      months_other: '{{count}} months',
      years_one: '{{count}} year',
      years_other: '{{count}} years',
    },
    showLabel: 'Show {{moreSteps}}',
  },
  /** Asked once, after the first step */
  categoryQuestion: {
    title: 'Where does this journey belong?',
    message: 'Pick the closest. You can change it later.',
    notNow: 'Not Now',
  },
  loadError: 'Couldn’t load this journey',
  refreshError: 'Couldn’t refresh this journey. Try again.',
  notAvailable: {
    title: 'This journey isn’t available',
    message: 'It may be private, or it may have been deleted.',
  },
  noSteps: {
    title: 'No steps yet',
    ownMessage: 'Start small. A line or a photo will do.',
    otherMessage: 'Steps will show here when {{name}} adds one.',
    otherMessageWithoutName: 'Steps will show here when one is added.',
  },
  menu: {
    title: 'Journey options',
    openLabel: 'More for this journey',
    edit: 'Edit Journey',
    share: 'Share',
    delete: 'Delete Journey',
  },
  deleteJourney: {
    title: 'Delete this journey?',
    messageWithoutSteps: '{{title}} will be deleted. This can’t be undone.',
    messageWithSteps_one:
      '{{title}} and its {{count}} step will be deleted, along with its photos, comments and every “I’m With You”. This can’t be undone.',
    messageWithSteps_other:
      '{{title}} and its {{count}} steps will be deleted, along with their photos, comments and every “I’m With You”. This can’t be undone.',
    confirm: 'Delete',
    error: 'Couldn’t delete your journey. Try again.',
  },
  stepMenu: {
    title: 'Step options',
    save: 'Save',
    removeFromSaved: 'Remove from Saved',
    share: 'Share',
    delete: 'Delete',
  },
  deleteStep: {
    title: 'Delete this step?',
    message: 'The step, its photos and its comments will be gone for good.',
    confirm: 'Delete',
    error: 'Couldn’t delete this step. Try again.',
  },
  reactionErrors: {
    like: 'Couldn’t send “I’m With You”. Try again.',
    unlike: 'Couldn’t take back “I’m With You”. Try again.',
    save: 'Couldn’t save this step. Try again.',
    removeFromSaved: 'Couldn’t remove this step from Saved. Try again.',
  },
  follow: {
    follow: 'Follow',
    following: 'Following',
    followLabel: 'Follow {{name}}',
    followingLabel: 'Following {{name}}. Unfollow',
    followError: 'Couldn’t follow @{{username}}. Try again.',
    unfollowError: 'Couldn’t unfollow @{{username}}. Try again.',
  },
  share: {
    journeyLabel: 'Share this journey',
    journeyMessage: '“{{title}}” on {{appName}}',
    stepMessage: 'A step from “{{title}}” on {{appName}}',
    linkCopied: 'Link copied',
    error: 'Couldn’t share the link. Try again.',
  },
} as const
