import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  runTransaction,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { lowerCount } from './counts.mts';
import { getUsersById } from './documentLookups.mts';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { toJourneySummary } from './journeyMappers.mts';
import { updateJourneyAndItsPosts } from './journeyPostSync.mts';
import { snapshotToEntity, snapshotsToEntities } from './mappers.mts';
import { deletePostsOfUser } from './postDeletion.mts';
import { fetchPosts } from './postQueries.mts';
import { toSearchKey } from './searchText.mts';
import {
  DEFAULT_JOURNEY_CATEGORY,
  type CreateJourneyRequest,
  type Journey,
  type JourneySummary,
  type MutationResult,
  type StoredUser,
  type UpdateJourneyRequest,
  type UpdateOwnProfileRequest,
  type UserProfile,
  type UserRelationship,
  type UserSummary,
} from './types.mts';
import { toUserProfile, toUserSummary } from './userMappers.mts';

const followId = (followerId: string, followingId: string): string => `${followerId}_${followingId}`;

/** Profiles, journeys and who follows whom. */
export class FirestoreProfileController extends FirestoreBaseController {
  // ----- Profile -----

  /** Null when the user does not exist. */
  public getProfile = async (userId: string): Promise<UserProfile | null> => {
    const user = await this.getUserProfile(userId);
    return user && toUserProfile(user);
  };

  /** The stored user document, used by the old screens. */
  public getUserProfile = async (userId: string): Promise<StoredUser | null> => {
    const snapshot = await getDoc(doc(this.ctx.db, 'users', userId));
    return snapshotToEntity<StoredUser>(snapshot);
  };

  public updateOwnProfile = async (request: UpdateOwnProfileRequest): Promise<UserProfile> => {
    const uid = requireUid(this.ctx);
    const displayName = request.displayName.trim();

    if (!displayName) {
      throw new Error('Display name is empty');
    }

    await updateDoc(doc(this.ctx.db, 'users', uid), {
      displayName,
      displayNameLower: toSearchKey(displayName),
      bio: request.bio.trim(),
      interests: request.interests,
      avatarUrl: request.avatarUrl,
      updatedAt: new Date(),
    });

    const profile = await this.getProfile(uid);

    if (!profile) {
      throw new Error('Profile not found');
    }

    return profile;
  };

  public deleteProfile = async (userId: string): Promise<MutationResult> => {
    const batch = writeBatch(this.ctx.db);
    batch.delete(doc(this.ctx.db, 'users', userId, 'private', 'account'));
    batch.delete(doc(this.ctx.db, 'users', userId));
    await batch.commit();
    return { success: true };
  };

  // ----- Journeys -----

  /** Newest first. Private journeys only when it is the signed-in user. */
  public getUserJourneys = async (userId: string): Promise<Journey[]> => {
    const isOwnUser = userId === this.ctx.getCurrentUid();
    const privacyFilters = isOwnUser ? [] : [where('isPrivate', '==', false)];
    const snapshot = await getDocs(
      query(
        collection(this.ctx.db, 'journeys'),
        ...privacyFilters,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
      ),
    );
    return snapshotsToEntities<Journey>(snapshot);
  };

  public getJourneySummaries = async (userId: string): Promise<JourneySummary[]> => {
    const journeys = await this.getUserJourneys(userId);
    return journeys.map(toJourneySummary);
  };

  public getJourney = async (journeyId: string): Promise<{ journey: Journey | null }> => {
    const snapshot = await getDoc(doc(this.ctx.db, 'journeys', journeyId));
    return { journey: snapshotToEntity<Journey>(snapshot) };
  };

  /** Null when the journey no longer exists. Throws when it is someone else's private one. */
  public getJourneySummary = async (journeyId: string): Promise<JourneySummary | null> => {
    const { journey } = await this.getJourney(journeyId);
    return journey && toJourneySummary(journey);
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

    const batch = writeBatch(this.ctx.db);
    batch.set(journeyRef, journey);
    batch.update(doc(this.ctx.db, 'users', uid), { journeysCount: increment(1) });
    await batch.commit();

    return { journey };
  };

  public updateJourney = async (
    journeyId: string,
    request: UpdateJourneyRequest,
  ): Promise<{ journey: Journey | null }> => {
    const { journey } = await this.getJourney(journeyId);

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
      return this.getJourney(journeyId);
    }

    await updateDoc(doc(this.ctx.db, 'journeys', journeyId), journeyChanges);
    return this.getJourney(journeyId);
  };

  /** Deletes the journey and all its steps. Safe to repeat if it stops halfway. */
  public deleteJourney = async (journeyId: string): Promise<MutationResult> => {
    const { journey } = await this.getJourney(journeyId);

    if (!journey) {
      return { success: true };
    }

    const posts = await fetchPosts(
      this.ctx,
      where('userId', '==', journey.userId),
      where('journeyId', '==', journeyId),
    );
    await deletePostsOfUser(this.ctx, journey.userId, posts);

    const journeyRef = doc(this.ctx.db, 'journeys', journeyId);
    const userRef = doc(this.ctx.db, 'users', journey.userId);

    await runTransaction(this.ctx.db, async (transaction) => {
      const [currentJourney, user] = await Promise.all([
        transaction.get(journeyRef),
        transaction.get(userRef),
      ]);

      if (!currentJourney.exists()) {
        return;
      }

      transaction.delete(journeyRef);
      transaction.update(userRef, { journeysCount: lowerCount(user, 'journeysCount') });
    });

    return { success: true };
  };

  // ----- Social -----

  public getFollowers = async (userId: string): Promise<UserSummary[]> => {
    const follows = await getDocs(
      query(collection(this.ctx.db, 'follows'), where('followingId', '==', userId)),
    );
    return this.fetchUserSummaries(follows.docs.map((follow) => follow.data().followerId as string));
  };

  public getFollowing = async (userId: string): Promise<UserSummary[]> => {
    const follows = await getDocs(
      query(collection(this.ctx.db, 'follows'), where('followerId', '==', userId)),
    );
    return this.fetchUserSummaries(follows.docs.map((follow) => follow.data().followingId as string));
  };

  /** How the signed-in user and the given user follow each other. */
  public getRelationship = async (userId: string): Promise<UserRelationship> => {
    const uid = requireUid(this.ctx);
    const [following, followedBy, target] = await Promise.all([
      getDoc(doc(this.ctx.db, 'follows', followId(uid, userId))),
      getDoc(doc(this.ctx.db, 'follows', followId(userId, uid))),
      this.getUserProfile(userId),
    ]);

    return {
      userId,
      isFollowing: following.exists(),
      isFollowedBy: followedBy.exists(),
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

    const followRef = doc(this.ctx.db, 'follows', followId(uid, targetUserId));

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

  public unfollowUser = async (targetUserId: string): Promise<void> => {
    const uid = requireUid(this.ctx);
    const followRef = doc(this.ctx.db, 'follows', followId(uid, targetUserId));
    const userRef = doc(this.ctx.db, 'users', uid);
    const targetUserRef = doc(this.ctx.db, 'users', targetUserId);

    await runTransaction(this.ctx.db, async (transaction) => {
      const [existingFollow, user, targetUser] = await Promise.all([
        transaction.get(followRef),
        transaction.get(userRef),
        transaction.get(targetUserRef),
      ]);

      if (!existingFollow.exists()) {
        return;
      }

      transaction.delete(followRef);
      transaction.update(userRef, { followingCount: lowerCount(user, 'followingCount') });

      // The other user may have deleted their account.
      if (targetUser.exists()) {
        transaction.update(targetUserRef, {
          followersCount: lowerCount(targetUser, 'followersCount'),
        });
      }
    });
  };

  private fetchUserSummaries = async (userIds: string[]): Promise<UserSummary[]> => {
    const usersById = await getUsersById(this.ctx, userIds);

    return userIds
      .map((userId) => usersById.get(userId))
      .filter((user): user is StoredUser => user !== undefined)
      .map(toUserSummary);
  };
}

export default FirestoreProfileController;
