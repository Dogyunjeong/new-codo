export const deleteAccount = {
  title: 'Delete Account',
  lead: 'This deletes your account for good. You can’t undo it, and we can’t bring anything back.',
  gone: {
    title: 'What you’ll lose',
    login: 'Your login and email address',
    profile: 'Your profile, username and photos',
    journeys: 'Your journeys and steps',
    activity: 'Your comments, your saved steps and every “I’m With You” you sent',
    people: 'Your followers, the people you follow and the people you blocked',
  },
  kept: {
    title: 'What stays on record',
    message:
      'To keep people safe, we keep reports you sent or that are about you, and blocks other people placed on you.',
    quotes:
      'Someone may have quoted one of your steps in a private step of their own. That quote stays, but it no longer shows your name or photo.',
  },
  /** For an account that was partly deleted before something stopped it */
  unfinished: {
    title: 'Finish Deleting',
    lead: 'Deleting your account started but didn’t finish. Some of your content may already be gone. Finish now, or log out and do it later.',
    logOut: 'Log Out and Finish Later',
  },
  identity: {
    title: 'Confirm it’s you',
    passwordLabel: 'Password for {{email}}',
    providerHelp: 'Log in once more with the account you use here.',
    submit: 'Continue',
    submitting: 'Checking…',
    appleElsewhere:
      'You log in with Apple, which doesn’t work on this device. To delete your account, open the app on an iPhone or iPad.',
    googleElsewhere:
      'You log in with Google, which doesn’t work on this device. To delete your account, open the app on a device where you can log in with Google.',
  },
  confirmDialog: {
    title: 'Delete your account for good?',
    message: 'Everything on the list will be gone, and you can’t get it back.',
    keep: 'Keep Account',
    confirm: 'Delete',
  },
  progress: {
    title: 'Deleting your account…',
    message: 'This can take a minute. Keep the app open until it’s done.',
  },
  messages: {
    offline: 'You’re offline. Connect to the internet and try again.',
    wrongGoogleAccount: 'That’s a different Google account. Choose the one you use here.',
    wrongAppleAccount: 'That’s a different Apple account. Use the one you log in with here.',
    googleCancelled: 'You closed Google before we could confirm it’s you. Try again.',
    appleCancelled: 'You closed Apple before we could confirm it’s you. Try again.',
    identityFailed: 'We couldn’t confirm it’s you. Try again.',
    contentLeft: 'Something went wrong before everything was deleted. Confirm it’s you to continue.',
    contentLeftOffline:
      'The connection dropped before everything was deleted. Connect to the internet, then confirm it’s you to continue.',
    loginLeft:
      'Your content is gone, but your login isn’t deleted yet. Confirm it’s you once more to finish.',
    loginLeftOffline:
      'Your content is gone, but your login isn’t deleted yet. Connect to the internet, then confirm it’s you to finish.',
  },
  /** Shown over the login screen, or over the screen of whoever is logged in now */
  signedOut: {
    nothingDeleted: 'You’re no longer logged in to that account, so nothing was deleted.',
    unfinished:
      'You’re no longer logged in to that account, so deleting it stopped. Log in to it again to finish.',
    beforeDeleting:
      'You’ve been logged out, and nothing was deleted. Log in again to delete your account.',
    loginUnconfirmed:
      'You’ve been logged out, and we couldn’t confirm that your login is deleted. If you can still log in, do that to finish deleting it.',
  },
  done: 'Your account is deleted.',
  appleAccessLeft: {
    title: 'Remove the app from Apple',
    message:
      'Your account is deleted, but Apple may still list this app. To remove it, go to account.apple.com and open Sign in with Apple.',
  },
} as const
