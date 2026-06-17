/**
 * Type bindings for the Firestore data layer.
 *
 * Re-exports the canonical entity types from `@base/shared-types` so callers
 * use the "current types". Note: `User` and `MediaType` are currently NOT
 * importable from the `@base/shared-types` root because both the `auth` and
 * `post` modules export those names via `export *` (a name collision). Until
 * that collision is resolved in shared-types, the stored user document shape
 * is mirrored here as `StoredUser` (matching `auth/User.type.mts` + the
 * denormalized social counts kept on the user document).
 */

export type {
  Journey,
  ProgressPost,
  Comment,
  Like,
  Follow,
  UserRelationship,
  Feed,
  FeedItem,
  CreateJourneyRequest,
  UpdateJourneyRequest,
  CreateProgressPostRequest,
  UpdateProgressPostRequest,
  CreateCommentRequest,
} from '@base/shared-types';

export { FeedItemType, PostType } from '@base/shared-types';
export { FileTypes } from '@base/shared-types';

/**
 * Stored user document (collection `users/{uid}`).
 * Mirrors `@base/shared-types` auth `User` plus denormalized social counts.
 */
export interface StoredUser {
  id: string;
  username: string;
  email: string;
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  isPrivate: boolean;
  followersCount: number;
  followingCount: number;
  journeysCount: number;
  stepsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface MutationResult {
  success: boolean;
}
