export const settings = {
  title: 'Settings',
  editProfile: 'Edit Profile',
  account: {
    title: 'Account',
    email: 'Email',
    changePassword: 'Change Password',
    changePasswordDescription: 'We’ll email you a link to set a new one',
    resetLinkSent: 'We sent a reset link to {{email}}',
    resetLinkFailed: 'Couldn’t send the email. Try again.',
  },
  about: {
    title: 'About',
    version: 'Version',
  },
  logOut: {
    action: 'Log Out',
    title: 'Log out?',
    message: 'You can log back in at any time. Your journeys and steps stay as they are.',
  },
} as const
