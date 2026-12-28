export const home = {
  ownJourney: {
    label: 'Your journey',
    noLineYet: 'One line is enough. There is no finish line here, only the next step.',
    startJourney: 'Start a Journey',
    loadFailed: 'Couldn’t load your last step',
  },
  story: {
    label: '{{name}}, {{journeyTitle}}',
    moreOptions: 'More options for {{name}}’s step',
  },
  emptyForYou: {
    title: 'No steps here yet',
    message: 'New steps from other people show up here.',
  },
  emptyFollowing: {
    title: 'Nobody here yet',
    message: 'Follow someone to see what happens next for them.',
    action: 'Go to Discover',
  },
} as const
