// Firestore-backed controllers — direct, serverless data access for the client.
// Same public method surface as the HTTP controllers, typed with @base/shared-types.

export * from './FirestoreContext.mts';
export * from './types.mts';
export * from './mappers.mts';

export { default as FirestoreAuthController } from './FirestoreAuthController.mts';
export { default as FirestoreProfileController } from './FirestoreProfileController.mts';
export { default as FirestorePostController } from './FirestorePostController.mts';
export { default as FirestoreFeedController } from './FirestoreFeedController.mts';

export type { EnsureUserInput } from './FirestoreAuthController.mts';
