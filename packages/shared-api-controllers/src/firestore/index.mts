// Firestore-backed controllers — direct, serverless data access for the client.
// Typed with @base/shared-types.

export * from './FirestoreContext.mts';
export * from './types.mts';
export * from './mappers.mts';

export { default as FirestoreAuthController } from './FirestoreAuthController.mts';
export { default as FirestoreProfileController } from './FirestoreProfileController.mts';
export { default as FirestorePostController } from './FirestorePostController.mts';
export { default as FirestoreCommentController } from './FirestoreCommentController.mts';
export { default as FirestoreReactionController } from './FirestoreReactionController.mts';
export { default as FirestoreMediaController } from './FirestoreMediaController.mts';
export { default as FirestoreSafetyController } from './FirestoreSafetyController.mts';
export { default as FirestoreUsernameController } from './FirestoreUsernameController.mts';
export { default as FirestoreFeedController } from './FirestoreFeedController.mts';
export { default as FirestoreAccountDeletionController } from './FirestoreAccountDeletionController.mts';

export type { EnsureUserInput } from './FirestoreAuthController.mts';
export { AccountChangedError, AccountDeletionUnfinishedError } from './accountDeletionErrors.mts';
export { UsernameError, type UsernameErrorCode } from './usernameErrors.mts';
export { QuotesNotRemovedError } from './quotesNotRemovedError.mts';
export { StepInspirationError, type StepInspirationErrorCode } from './stepInspirationError.mts';
export { isStepSaveRefused } from './stepSaveRefusal.mts';
