/**
 * Type bindings for the Firestore data layer: the shared types, plus the
 * shapes that exist only as stored documents.
 */

export type {
  Journey,
  ProgressPost,
  Comment,
  UserRelationship,
  CreateJourneyRequest,
  UpdateJourneyRequest,
  JourneyCategory,
  JourneySummary,
  AuthorDetails,
  UserSummary,
  UserProfile,
  UpdateOwnProfileRequest,
  StepDetails,
  StepInspiration,
  StepPage,
  StepExcerpt,
  StepOutcome,
  StepStory,
  StepStoryPage,
  JourneyLineStep,
  StepOnLine,
  StepNeighbors,
  StepMark,
  StepAnswer,
  OwnJourney,
  CreateStepRequest,
  CommentDetails,
  ReportReason,
  StepReport,
  UserBlock,
  UsernameCheck,
} from '@base/shared-types';

export {
  PostType,
  DEFAULT_JOURNEY_CATEGORY,
  STEP_CONTENT_MAX_LENGTH,
  ACTIVE_JOURNEY_MAX_DAYS_SINCE_LAST_STEP,
  RESERVED_USERNAMES,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
} from '@base/shared-types';
export { FileTypes } from '@base/shared-types';

/**
 * Stored user document (collection `users/{uid}`).
 * Anyone can read it, so the email is kept apart in `users/{uid}/private/account`.
 */
export interface StoredUser {
  id: string;
  /** Unique: usernames/{username} names this user as its owner. */
  username: string;
  /** False while the name is one the app made up. Missing on users from before that. */
  isUsernameChosen?: boolean;
  displayName?: string;
  /** Lowercase display name, kept only for prefix search. */
  displayNameLower: string;
  bio?: string;
  avatarUrl?: string;
  interests: string[];
  isPrivate: boolean;
  followersCount: number;
  followingCount: number;
  journeysCount: number;
  stepsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Stored in `users/{uid}/private/account`, which only the user can read. */
export interface StoredAccount {
  /** Null when the user signed up without sharing one. */
  email?: string | null;
  updatedAt?: Date;
  /** Set once the user began to delete their account. From then on there is no way back. */
  deletionStartedAt?: Date;
  /** For firestore.rules: the own comment that the same write deletes from a private post. */
  deletedCommentId?: string;
}

export interface MutationResult {
  success: boolean;
}
