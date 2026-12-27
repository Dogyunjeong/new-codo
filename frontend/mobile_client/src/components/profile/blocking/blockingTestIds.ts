export const blockingTestIds = {
  menuButton: 'other-profile-menu-button',
  menu: 'other-profile-menu',
  menuBlockButton: 'other-profile-menu-block-button',
  menuCancelButton: 'other-profile-menu-cancel-button',
  blockedProfile: 'blocked-profile',
  blockedProfileUnblockButton: 'blocked-profile-unblock-button',
  /** Also the start of the back button's id: `-back-button` */
  peopleHeader: 'blocked-people-header',
  peopleList: 'blocked-people-list',
  personRow: (userId: string) => `blocked-person-${userId}`,
  unblockButton: (userId: string) => `unblock-button-${userId}`,
  unblockDialog: 'unblock-person-dialog',
  empty: 'blocked-people-empty',
  loadError: 'blocked-people-load-error',
} as const
