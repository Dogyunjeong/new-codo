export const journeyDetail = {
  screenTitle: 'Journey',
  startedOn: 'Started {{date}}',
  stepsTitle: 'Steps',
  addStep: 'Add Step',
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
      '{{title}} and its {{count}} step will be deleted, along with its photos, likes and comments. This can’t be undone.',
    messageWithSteps_other:
      '{{title}} and its {{count}} steps will be deleted, along with their photos, likes and comments. This can’t be undone.',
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
    like: 'Couldn’t like this step. Try again.',
    unlike: 'Couldn’t remove your like. Try again.',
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
  unfollow: {
    title: 'Unfollow @{{username}}?',
    message:
      '{{name}}’s new steps will no longer show in your Following tab. You can follow again at any time.',
    confirm: 'Unfollow',
  },
  share: {
    journeyLabel: 'Share this journey',
    journeyMessage: '“{{title}}” on {{appName}}',
    stepMessage: 'A step from “{{title}}” on {{appName}}',
    linkCopied: 'Link copied',
    error: 'Couldn’t share the link. Try again.',
  },
} as const
