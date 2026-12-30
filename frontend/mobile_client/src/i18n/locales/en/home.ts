export const home = {
  tabs: {
    label: 'Feed',
    forYou: 'For You',
    following: 'Following',
  },
  shareBar: {
    placeholder: 'Share your next step...',
    openOwnProfile: 'Your profile',
    addStep: 'Add a step',
  },
  loadFailed: 'Couldn’t load your feed',
  refreshFailed: 'Couldn’t refresh your feed',
  loadMore: 'Load More',
  loadMoreAgain: 'Try Again',
  emptyForYou: {
    title: 'No steps here yet',
    message: 'New steps show up here. Yours could be the first.',
    action: 'Add a Step',
  },
  emptyFollowing: {
    title: 'Nobody here yet',
    message: 'Follow someone to see what happens next for them.',
    action: 'Go to Discover',
  },
  emptyCategory: {
    title: 'No steps in {{category}} yet',
    message: 'New steps show up here. Yours could be the first.',
    action: 'Add a Step',
  },
} as const
