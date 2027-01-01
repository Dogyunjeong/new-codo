/** The testIDs shared by the app and its end-to-end tests. */
export const testIds = {
  // Authentication screens
  auth: {
    emailInput: 'auth-email-input',
    passwordInput: 'auth-password-input',
    nameInput: 'auth-name-input',
    loginButton: 'auth-login-button',
    signupButton: 'auth-signup-button',
    googleButton: 'auth-google-button',
    appleButton: 'auth-apple-button',
    forgotPasswordButton: 'auth-forgot-password-button',
    errorMessage: 'auth-error-message',
  },

  // Feed screen
  feed: {
    feedList: 'feed-list',
    postCard: (id: string) => `post-card-${id}`,
    refreshControl: 'feed-refresh',
    storyBar: 'feed-story-bar',
    addStepButton: 'feed-add-step-button',
    journeyStepTile: (postId: string) => `journey-step-tile-${postId}`,
    tabBar: 'feed-tab-bar',
    tab: (name: string) => `tab-${name}`,
    likeButton: (postId: string) => `like-button-${postId}`,
    commentButton: (postId: string) => `comment-button-${postId}`,
    saveButton: (postId: string) => `save-button-${postId}`,
    relateButton: (postId: string) => `relate-button-${postId}`,
    moreButton: (postId: string) => `more-button-${postId}`,
  },

  // Post creation
  post: {
    textInput: 'post-text-input',
    cameraButton: 'post-camera-button',
    galleryButton: 'post-gallery-button',
    submitButton: 'post-submit-button',
    cancelButton: 'post-cancel-button',
    deleteMediaButton: (index: number) => `delete-media-${index}`,
  },

  // Profile screen
  profile: {
    header: 'profile-header',
    avatar: 'profile-avatar',
    username: 'profile-username',
    bio: 'profile-bio',
    stats: 'profile-stats',
    followersCount: 'profile-followers-count',
    followingCount: 'profile-following-count',
    postsCount: 'profile-posts-count',
    followButton: 'profile-follow-button',
    editButton: 'profile-edit-button',
    settingsButton: 'profile-settings-button',
    journeyCard: (id: string) => `journey-card-${id}`,
    tabSelector: 'profile-tab-selector',
  },

  // Navigation
  navigation: {
    homeTab: 'nav-home-tab',
    discoverTab: 'nav-discover-tab',
    createTab: 'nav-create-tab',
    journeyTab: 'nav-journey-tab',
    profileTab: 'nav-profile-tab',
  },

  // Common elements
  common: {
    loadingIndicator: 'loading-indicator',
    errorView: 'error-view',
    retryButton: 'retry-button',
    emptyState: 'empty-state',
    modalOverlay: 'modal-overlay',
    modalCloseButton: 'modal-close-button',
    toast: 'toast',
    confirmDialog: 'confirm-dialog',
    confirmButton: 'confirm-dialog-confirm-button',
    cancelButton: 'confirm-dialog-cancel-button',
    bottomSheet: 'bottom-sheet',
  },

  // A step in a profile's or journey's timeline. A story on Home uses the
  // `feed` ids: the tabs stay mounted together, so one step can be on both.
  timeline: {
    stepCard: (stepId: string) => `timeline-step-card-${stepId}`,
    likeButton: (stepId: string) => `timeline-like-button-${stepId}`,
    commentButton: (stepId: string) => `timeline-comment-button-${stepId}`,
    saveButton: (stepId: string) => `timeline-save-button-${stepId}`,
    shareButton: (stepId: string) => `timeline-share-button-${stepId}`,
    moreButton: (stepId: string) => `timeline-more-button-${stepId}`,
  },
} as const
