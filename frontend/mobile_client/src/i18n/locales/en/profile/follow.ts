export const follow = {
  button: {
    follow: 'Follow',
    following: 'Following',
    followLabel: 'Follow {{name}}',
    followingLabel: 'Following {{name}}. Unfollow',
  },
  announcement: {
    followed: 'Following {{name}}',
    unfollowed: 'Unfollowed {{name}}',
  },
  unfollowSheet: {
    title: 'Unfollow @{{username}}?',
    message:
      '{{firstName}}’s new steps will no longer show in your Following tab. You can follow again at any time.',
    confirm: 'Unfollow',
  },
  saveError: {
    follow: 'Couldn’t follow @{{username}}',
    unfollow: 'Couldn’t unfollow @{{username}}',
  },
  list: {
    fallbackTitle: 'People',
    username: '@{{username}}',
    personLabel: '{{name}}, @{{username}}',
    tabs: {
      following: 'Following',
      followers: 'Followers',
      followingWithCount: 'Following {{total}}',
      followersWithCount: 'Followers {{total}}',
    },
    emptyOwnFollowing: {
      title: 'Not following anyone yet',
      message: 'Follow people whose steps speak to you. Their new steps show in your Following tab.',
      action: 'Find People',
    },
    emptyOwnFollowers: {
      title: 'No followers yet',
      message: 'When someone follows you, you will see them here.',
    },
    emptyFollowing: 'Not following anyone yet',
    emptyFollowers: 'No followers yet',
    notFound: {
      title: 'This profile isn’t available',
      message: 'The account may have been deleted, or the username may have changed.',
    },
    loadError: 'Couldn’t load this list',
  },
} as const
