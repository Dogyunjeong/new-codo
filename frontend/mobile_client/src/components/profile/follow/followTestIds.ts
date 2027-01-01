export const followTestIds = {
  followButton: (userId: string) => `follow-button-${userId}`,
  unfollowSheet: 'unfollow-sheet',
  confirmUnfollowButton: 'unfollow-sheet-confirm-button',
  cancelUnfollowButton: 'unfollow-sheet-cancel-button',
  list: 'follow-list',
  listHeader: 'follow-list-header',
  followingTab: 'follow-list-following-tab',
  followersTab: 'follow-list-followers-tab',
  personLink: (userId: string) => `follow-list-person-${userId}`,
  loading: 'follow-list-loading',
} as const
