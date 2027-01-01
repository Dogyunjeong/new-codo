import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { removeFollow } from './followRemoval.mts';
import { addFollow, fetchFollowers, fetchFollowing } from './follows.mts';
import { deleteJourneyAndItsPosts } from './journeyDeletion.mts';
import { saveJourneyChanges, saveNewJourney } from './journeySaving.mts';
import { fetchJourneySummaries, fetchJourneySummary } from './journeySummaries.mts';
import { fetchOwnJourneys } from './ownJourneys.mts';
import { saveOwnProfile } from './ownProfileSaving.mts';
import type {
  CreateJourneyRequest,
  Journey,
  JourneySummary,
  OwnJourney,
  UpdateJourneyRequest,
  UpdateOwnProfileRequest,
  UserProfile,
  UserRelationship,
  UserSummary,
} from './types.mts';
import { fetchUserProfile } from './userProfiles.mts';
import { fetchUserRelationship } from './userRelationships.mts';

/** Profiles, journeys and who follows whom. */
export class FirestoreProfileController extends FirestoreBaseController {
  // ----- Profile -----

  /** Null when the user does not exist. Also works for people hidden by a block. */
  public getProfile = async (userId: string): Promise<UserProfile | null> =>
    fetchUserProfile(this.ctx, userId);

  public updateOwnProfile = async (request: UpdateOwnProfileRequest): Promise<UserProfile> =>
    saveOwnProfile(this.ctx, request);

  // ----- Journeys -----

  /**
   * Newest first. Private journeys only when it is the signed-in user, and none
   * when the user is hidden by a block.
   */
  public getJourneySummaries = async (userId: string): Promise<JourneySummary[]> =>
    fetchJourneySummaries(this.ctx, userId);

  /**
   * The signed-in user's journeys with their last steps: the one with the latest step
   * first, those without steps last.
   */
  public getOwnJourneys = async (): Promise<OwnJourney[]> => fetchOwnJourneys(this.ctx);

  /**
   * Null when the journey no longer exists or its owner is hidden by a block.
   * Throws when it is someone else's private one.
   */
  public getJourneySummary = async (journeyId: string): Promise<JourneySummary | null> =>
    fetchJourneySummary(this.ctx, journeyId);

  public createJourney = async (request: CreateJourneyRequest): Promise<{ journey: Journey }> => ({
    journey: await saveNewJourney(this.ctx, request),
  });

  public updateJourney = async (
    journeyId: string,
    request: UpdateJourneyRequest,
  ): Promise<{ journey: Journey | null }> => ({
    journey: await saveJourneyChanges(this.ctx, journeyId, request),
  });

  /** Deletes the journey and all its steps. Safe to repeat if it stops halfway. */
  public deleteJourney = async (journeyId: string): Promise<void> =>
    deleteJourneyAndItsPosts(this.ctx, journeyId);

  // ----- Social -----

  /** Leaves out people hidden by a block, as does `getFollowing`. */
  public getFollowers = async (userId: string): Promise<UserSummary[]> =>
    fetchFollowers(this.ctx, userId);

  public getFollowing = async (userId: string): Promise<UserSummary[]> =>
    fetchFollowing(this.ctx, userId);

  /** Whether the signed-in user follows the given one, and who of the two blocks the other. */
  public getRelationship = async (userId: string): Promise<UserRelationship> =>
    fetchUserRelationship(this.ctx, userId);

  /** Safe to repeat: the counts move only when the follow really changes. */
  public followUser = async (targetUserId: string): Promise<void> =>
    addFollow(this.ctx, targetUserId);

  public unfollowUser = async (targetUserId: string): Promise<void> =>
    removeFollow(this.ctx, requireUid(this.ctx), targetUserId);
}

export default FirestoreProfileController;
