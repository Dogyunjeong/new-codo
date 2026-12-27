export const profileView = {
  title: 'Profile',
  username: '@{{username}}',
  buttons: {
    edit: 'Edit',
    editLabel: 'Edit profile',
    settingsLabel: 'Settings',
    addBio: 'Add a Bio',
  },
  stats: {
    steps: 'Steps',
    following: 'Following',
    followers: 'Followers',
    label: '{{name}}: {{total}}',
  },
  shortCount: {
    thousands: '{{amount}}K',
    millions: '{{amount}}M',
  },
  journeys: {
    title: '{{firstName}}’s Journey',
    viewAll: 'View All',
    viewAllLabel: 'View all journeys',
    empty: {
      title: 'No journeys yet',
      message: 'A journey holds the steps you take toward something that matters to you.',
      action: 'New Journey',
    },
  },
  tabs: {
    mySteps: 'My Steps',
    saved: 'Saved',
    related: 'Related',
  },
  steps: {
    title: '{{firstName}}’s Steps',
    loading: 'Loading steps',
    emptyMySteps: {
      title: 'No steps yet',
      message: 'Your steps will show here, newest first.',
      action: 'Add Step',
    },
    emptySaved: {
      title: 'Nothing saved yet',
      message: 'Tap the bookmark on a step to keep it here. Only you can see what you save.',
      action: 'Find Steps',
    },
    emptyRelated: {
      title: 'No related steps yet',
      message:
        'When a step speaks to you, tap Relate and share your own. It will show here with the step that inspired it.',
      action: 'Go to Home',
    },
    emptyOther: {
      title: 'No steps yet',
      message: 'When {{firstName}} shares a journey or a step, it will show here.',
    },
    loadError: 'Couldn’t load these steps',
  },
  menu: {
    title: 'Step options',
    save: 'Save',
    removeFromSaved: 'Remove from Saved',
    share: 'Share',
    delete: 'Delete',
  },
  deleteDialog: {
    title: 'Delete this step?',
    message: 'The step, its photos and its comments will be gone for good.',
    confirm: 'Delete',
  },
  share: {
    stepWithText: '“{{text}}”\n{{name}} on HeroJourney',
    stepWithoutText: 'A step by {{name}} on HeroJourney',
    copied: 'Copied. Paste it wherever you want to share it.',
  },
  loadError: {
    own: 'Couldn’t load your profile',
    other: 'Couldn’t load this profile',
  },
  notFound: {
    title: 'This profile isn’t available',
    message: 'The account may have been deleted, or the link may be wrong.',
  },
  actionError: {
    refresh: 'Couldn’t refresh. Check your connection and try again.',
    like: 'Couldn’t like this step',
    unlike: 'Couldn’t remove your like',
    save: 'Couldn’t save this step',
    unsave: 'Couldn’t remove this step from Saved',
    delete: 'Couldn’t delete this step',
    share: 'Couldn’t share this step',
  },
} as const
