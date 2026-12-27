/**
 * The testIDs of the auth screens that `testIds.auth` lacks. The shared fields,
 * buttons and the message box use the ids in `testIds.auth`.
 */
export const authTestIds = {
  usernameInput: 'auth-username-input',
  signUpLink: 'auth-sign-up-link',
  logInLink: 'auth-log-in-link',
  logInInsteadLink: 'auth-log-in-instead-link',
  termsLink: 'auth-terms-link',
  privacyPolicyLink: 'auth-privacy-policy-link',
  /** Its back button is `auth-forgot-password-header-back-button`. */
  forgotPasswordHeader: 'auth-forgot-password-header',
  sendResetLinkButton: 'auth-send-reset-link-button',
  resetLinkSentNotice: 'auth-reset-link-sent-notice',
  backToLogInButton: 'auth-back-to-log-in-button',
  resendLinkButton: 'auth-resend-link-button',
  /** The line `@brave_little_comet` under the word blocks */
  usernameSuggestion: 'auth-username-suggestion',
  usernameSuggestionLoading: 'auth-username-suggestion-loading',
  shuffleUsernameButton: 'auth-shuffle-username-button',
  typeOwnUsernameButton: 'auth-type-own-username-button',
  backToSuggestionsButton: 'auth-back-to-suggestions-button',
  useUsernameButton: 'auth-use-username-button',
} as const
