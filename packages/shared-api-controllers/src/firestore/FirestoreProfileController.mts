import {
  collection,
  doc,
  getDoc,
  getDocsFromServer,
  increment,
  orderBy,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import { getUserSummaries } from './documentLookups.mts';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { removeFollow } from './followRemoval.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { deleteJourneyAndItsPosts } from './journeyDeletion.mts';
import { toJourneySummary, toOwnJourneySummary } from './journeyMappers.mts';
import { updateJourneyAndItsPosts } from './journeyPostSync.mts';
import { snapshotToEntity, snapshotsToEntities } from './mappers.mts';
import { commitWrites } from './onlineWrites.mts';
import { fetchOwnJourneys } from './ownJourneys.mts';
import { fetchOwnPrivatePosts } from './ownPrivatePosts.mts';
import { toBlockId, toFollowId } from './relationIds.mts';
import { toSearchKey } from './searchText.mts';
import {
  DEFAULT_JOURNEY_CATEGORY,
  type CreateJourneyRequest,
  type Journey,
  type JourneySummary,
  type MutationResult,
  type OwnJourney,
  type StoredUser,
  type UpdateJourneyRequest,
  type UpdateOwnProfileRequest,
  type UserProfile,
  type UserRelationship,
  type UserSummary,
} from './types.mts';
import { toOwnUserProfile, toUserProfile } from './userMappers.mts';

const toNameChanges = (
  typedName: string | undefined,
): Partial<Pick<StoredUser, 'displayName' | 'displayNameLower'>> => {
  if (typedName === undefined) {
    return {};
  }

  const displayName = typedName.trim();

  if (!displayName) {
    throw new Error('Display name is empty');
  }

  return { displayName, displayNameLower: toSearchKey(displayName) };
};

/** Profiles, journeys and who follows whom. */
export class FirestoreProfileController extends FirestoreBaseController {
  // ----- Profile -----

  /** Null when the user does not exist. Also works for people hidden by a block. */
  public getProfile = async (userId: string): Promise<UserProfile | null> => {
    if (userId === this.ctx.getCurrentUid()) {
      return this.getOwnProfile(userId);
    }

    const user = await this.getUserProfile(userId);
    return user && toUserProfile(user);
  };

  private getOwnProfile = async (uid: string): Promise<UserProfile | null> => {
    const [user, ownPrivatePosts] = await Promise.all([
      this.getUserProfile(uid),
      fetchOwnPrivatePosts(this.ctx),
    ]);
    return user && toOwnUserProfile(user, ownPrivatePosts);
  };

  /** The stored user document, used by the old screens. */
  public getUserProfile = async (userId: string): Promise<StoredUser | null> => {
    const snapshot = await getDoc(doc(this.ctx.db, 'users', userId));
    return snapshotToEntity<StoredUser>(snapshot);
  };

  public updateOwnProfile = async (request: UpdateOwnProfileRequest): Promise<UserProfile> => {
    const uid = requireUid(this.ctx);
    const nameChanges = toNameChanges(request.displayName);

    const userRef = doc(this.ctx.db, 'users', uid);

    // Everything in the result is read before saving, never after it: if such a read
    // failed, the app would delete the new avatar while the profile shows it.
    const ownPrivatePosts = await fetchOwnPrivatePosts(this.ctx);

    return runTransaction(this.ctx.db, async (transaction) => {
      const user = snapshotToEntity<StoredUser>(await transaction.get(userRef));

      if (!user) {
        throw new Error('Profile not found');
      }

      const changes = {
        ...nameChanges,
        bio: request.bio.trim(),
        interests: request.interests,
        avatarUrl: request.avatarUrl ?? user.avatarUrl,
        updatedAt: new Date(),
      };
      transaction.update(userRef, changes);

      return toOwnUserProfile({ ...user, ...changes }, ownPrivatePosts);
    });
  };

  // ----- Journeys -----

  /**
   * Newest first. Private journeys only when it is the signed-in user, and none
   * when the user is hidden by a block.
   */
  public getUserJourneys = async (userId: string): Promise<Journey[]> => {
    const isOwnUser = userId === this.ctx.getCurrentUid();
    const privacyFilters = isOwnUser ? [] : [where('isPrivate', '==', false)];
    const [snapshot, hiddenUserIds] = await Promise.all([
      getDocsFromServer(
        query(
          collection(this.ctx.db, 'journeys'),
          ...privacyFilters,
          where('userId', '==', userId),
          orderBy('createdAt', 'desc'),
        ),
      ),
      getHiddenUserIds(this.ctx),
    ]);

    if (hiddenUserIds.has(userId)) {
      return [];
    }

    return snapshotsToEntities<Journey>(snapshot);
  };

  public getJourneySummaries = async (userId: string): Promise<JourneySummary[]> => {
    if (userId === this.ctx.getCurrentUid()) {
      return this.getOwnJourneySummaries(userId);
    }

    const journeys = await this.getUserJourneys(userId);
    return journeys.map(toJourneySummary);
  };

  private getOwnJourneySummaries = async (uid: string): Promise<JourneySummary[]> => {
    const [journeys, ownPrivatePosts] = await Promise.all([
      this.getUserJourneys(uid),
      fetchOwnPrivatePosts(this.ctx),
    ]);
    return journeys.map((journey) => toOwnJourneySummary(journey, ownPrivatePosts));
  };

  /**
   * The signed-in user's journeys with their last steps: the one with the latest step
   * first, those without steps last.
   */
  public getOwnJourneys = async (): Promise<OwnJourney[]> => fetchOwnJourneys(this.ctx);

  /** Null when the journey no longer exists or its owner is hidden by a block. */
  public getJourney = async (journeyId: string): Promise<{ journey: Journey | null }> => {
    const [journey, hiddenUserIds] = await Promise.all([
      this.getStoredJourney(journeyId),
      getHiddenUserIds(this.ctx),
    ]);

    if (journey && hiddenUserIds.has(journey.userId)) {
      return { journey: null };
    }

    return { journey };
  };

  /**
   * Null when the journey no longer exists or its owner is hidden by a block.
   * Throws when it is someone else's private one.
   */
  public getJourneySummary = async (journeyId: string): Promise<JourneySummary | null> => {
    const { journey } = await this.getJourney(journeyId);

    if (!journey) {
      return null;
    }

    if (journey.userId === this.ctx.getCurrentUid()) {
      return toOwnJourneySummary(journey, await fetchOwnPrivatePosts(this.ctx));
    }

    return toJourneySummary(journey);
  };

  public createJourney = async (request: CreateJourneyRequest): Promise<{ journey: Journey }> => {
    const uid = requireUid(this.ctx);
    const journeyRef = doc(collection(this.ctx.db, 'journeys'));
    const now = new Date();

    const journey: Journey = {
      id: journeyRef.id,
      userId: uid,
      title: request.title,
      titleLower: toSearchKey(request.title),
      description: request.description,
      category: request.category ?? DEFAULT_JOURNEY_CATEGORY,
      emoji: request.emoji,
      color: request.color,
      isPrivate: request.isPrivate ?? false,
      stepsCount: 0,
      lastStepAt: null,
      createdAt: now,
      updatedAt: now,
    };

    await runTransaction(this.ctx.db, async (transaction) => {
      const savedJourney = await transaction.get(journeyRef);

      // An earlier try was saved, but its answer got lost.
      if (savedJourney.exists()) {
        return;
      }

      transaction.set(journeyRef, journey);
      transaction.update(doc(this.ctx.db, 'users', uid), { journeysCount: increment(1) });
    });

    return { journey };
  };

  public updateJourney = async (
    journeyId: string,
    request: UpdateJourneyRequest,
  ): Promise<{ journey: Journey | null }> => {
    const journey = await this.getStoredJourney(journeyId);

    if (!journey) {
      throw new Error('Journey not found');
    }

    // Left-out fields must keep their value, so drop them before merging.
    const requestedChanges = Object.fromEntries(
      Object.entries(request).filter(([, value]) => value !== undefined),
    ) as UpdateJourneyRequest;
    const title = requestedChanges.title ?? journey.title;
    const journeyChanges: Partial<Journey> = {
      ...requestedChanges,
      titleLower: toSearchKey(title),
      updatedAt: new Date(),
    };
    const isCopiedToPosts =
      'title' in requestedChanges ||
      'category' in requestedChanges ||
      'isPrivate' in requestedChanges;

    if (isCopiedToPosts) {
      await updateJourneyAndItsPosts(this.ctx, journey, journeyChanges);
      return { journey: await this.getStoredJourney(journeyId) };
    }

    await commitWrites(this.ctx, (transaction) => {
      transaction.update(doc(this.ctx.db, 'journeys', journeyId), journeyChanges);
    });
    return { journey: await this.getStoredJourney(journeyId) };
  };

  /** Deletes the journey and all its steps. Safe to repeat if it stops halfway. */
  public deleteJourney = async (journeyId: string): Promise<MutationResult> => {
    await deleteJourneyAndItsPosts(this.ctx, journeyId);
    return { success: true };
  };

  private getStoredJourney = async (journeyId: string): Promise<Journey | null> =>
    snapshotToEntity<Journey>(await getDoc(doc(this.ctx.db, 'journeys', journeyId)));

  // ----- Social -----

  /** Leaves out people hidden by a block, as does `getFollowing`. */
  public getFollowers = async (userId: string): Promise<UserSummary[]> => {
    const follows = await getDocsFromServer(
      query(collection(this.ctx.db, 'follows'), where('followingId', '==', userId)),
    );
    return this.getVisibleUserSummaries(
      follows.docs.map((follow) => follow.data().followerId as string),
    );
  };

  public getFollowing = async (userId: string): Promise<UserSummary[]> => {
    const follows = await getDocsFromServer(
      query(collection(this.ctx.db, 'follows'), where('followerId', '==', userId)),
    );
    return this.getVisibleUserSummaries(
      follows.docs.map((follow) => follow.data().followingId as string),
    );
  };

  /** How the signed-in user and the given user follow or block each other. */
  public getRelationship = async (userId: string): Promise<UserRelationship> => {
    const uid = requireUid(this.ctx);
    const [following, followedBy, blockByMe, blockOfMe, target] = await Promise.all([
      getDoc(doc(this.ctx.db, 'follows', toFollowId(uid, userId))),
      getDoc(doc(this.ctx.db, 'follows', toFollowId(userId, uid))),
      getDoc(doc(this.ctx.db, 'blocks', toBlockId(uid, userId))),
      getDoc(doc(this.ctx.db, 'blocks', toBlockId(userId, uid))),
      this.getUserProfile(userId),
    ]);

    return {
      userId,
      isFollowing: following.exists(),
      isFollowedBy: followedBy.exists(),
      isBlockedByMe: blockByMe.exists(),
      isBlockingMe: blockOfMe.exists(),
      followersCount: target?.followersCount ?? 0,
      followingCount: target?.followingCount ?? 0,
    };
  };

  /** Safe to repeat: the counts move only when the follow really changes. */
  public followUser = async (targetUserId: string): Promise<void> => {
    const uid = requireUid(this.ctx);

    if (uid === targetUserId) {
      throw new Error('Cannot follow yourself');
    }

    const followRef = doc(this.ctx.db, 'follows', toFollowId(uid, targetUserId));

    await runTransaction(this.ctx.db, async (transaction) => {
      const existingFollow = await transaction.get(followRef);

      if (existingFollow.exists()) {
        return;
      }

      transaction.set(followRef, {
        followerId: uid,
        followingId: targetUserId,
        createdAt: new Date(),
      });
      transaction.update(doc(this.ctx.db, 'users', uid), { followingCount: increment(1) });
      transaction.update(doc(this.ctx.db, 'users', targetUserId), { followersCount: increment(1) });
    });
  };

  public unfollowUser = async (targetUserId: string): Promise<void> =>
    removeFollow(this.ctx, requireUid(this.ctx), targetUserId);

  private getVisibleUserSummaries = async (userIds: string[]): Promise<UserSummary[]> => {
    const hiddenUserIds = await getHiddenUserIds(this.ctx);
    return getUserSummaries(
      this.ctx,
      userIds.filter((userId) => !hiddenUserIds.has(userId)),
    );
  };
}

export default FirestoreProfileController;
