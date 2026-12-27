export const blocking = {
  title: 'Blocked People',
  explanation:
    'You and the people you block don’t see each other’s profile, journeys, steps or comments.',
  listLabel: 'Blocked people',
  loadError: 'Couldn’t load this list',
  unblock: 'Unblock',
  unblockLabel: 'Unblock {{name}}',
  empty: {
    title: 'You haven’t blocked anyone',
    message: 'To block someone, open their profile and tap the menu at the top.',
  },
  menu: {
    title: 'Profile options',
    openLabel: 'Options for {{name}}',
    block: 'Block {{name}}',
  },
  blockedProfile: {
    title: 'You blocked {{name}}',
    message:
      'You don’t see each other’s profile, journeys, steps or comments. {{firstName}} hasn’t been told.',
  },
  unblockDialog: {
    title: 'Unblock {{name}}?',
    message:
      'You can see each other’s profile, journeys, steps and comments again. You won’t be following each other.',
  },
  toasts: {
    unblocked: 'You unblocked {{name}}',
    unblockFailed: 'Couldn’t unblock {{name}}. Try again.',
  },
} as const
