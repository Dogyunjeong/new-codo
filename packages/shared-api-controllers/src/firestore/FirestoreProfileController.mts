import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  runTransaction,
  increment,
} from 'firebase/firestore';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { snapshotToEntity, snapshotsToEntities } from './mappers.mts';
import type {
  Journey,
  UserRelationship,
  CreateJourneyRequest,
  UpdateJourneyRequest,
  StoredUser,
} from './types.mts';
import { MutationResult } from './types.mts';

const followId = (followerId: string, followingId: string): string => `${followerId}_${followingId}`;

/**
 * Firestore-backed profile/journey/social controller.
 * Mirrors the HTTP `ProfileController` method surface, typed with shared-types.
 */
export class FirestoreProfileController extends FirestoreBaseController {
  // ----- Profile -----
  public getUserProfile = async (userId: string): Promise<StoredUser | null> => {
    const snap = await getDoc(doc(this.ctx.db, 'users', userId));
    return snapshotToEntity<StoredUser>(snap);
  };

  public updateProfile = async (
    userId: string,
    profileData: Partial<StoredUser>,
  ): Promise<StoredUser | null> => {
    const ref = doc(this.ctx.db, 'users', userId);
    await updateDoc(ref, { ...profileData, updatedAt: new Date() });
    return this.getUserProfile(userId);
  };

  public deleteProfile = async (userId: string): Promise<MutationResult> => {
    await deleteDoc(doc(this.ctx.db, 'users', userId));
    return { success: true };
  };

  // ----- Journeys -----
  public getUserJourneys = async (userId: string): Promise<Journey[]> => {
    const q = query(
      collection(this.ctx.db, 'journeys'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
    );
    const snap = await getDocs(q);
    return snapshotsToEntities<Journey>(snap);
  };

  public getJourney = async (journeyId: string): Promise<{ journey: Journey | null }> => {
    const snap = await getDoc(doc(this.ctx.db, 'journeys', journeyId));
    return { journey: snapshotToEntity<Journey>(snap) };
  };

  public createJourney = async (
    journeyData: CreateJourneyRequest & { userId?: string },
  ): Promise<{ journey: Journey }> => {
    const uid = journeyData.userId || requireUid(this.ctx);
    const ref = doc(collection(this.ctx.db, 'journeys'));
    const now = new Date();

    const journey: Journey = {
      id: ref.id,
      userId: uid,
      title: journeyData.title,
      description: journeyData.description,
      isPrivate: journeyData.isPrivate ?? false,
      createdAt: now,
      updatedAt: now,
    };

    await runTransaction(this.ctx.db, async (tx) => {
      tx.set(ref, { ...journey, stepsCount: 0 });
      tx.update(doc(this.ctx.db, 'users', uid), { journeysCount: increment(1) });
    });

    return { journey };
  };

  public updateJourney = async (
    journeyId: string,
    journeyData: UpdateJourneyRequest,
  ): Promise<{ journey: Journey | null }> => {
    const ref = doc(this.ctx.db, 'journeys', journeyId);
    await updateDoc(ref, { ...journeyData, updatedAt: new Date() });
    return this.getJourney(journeyId);
  };

  public deleteJourney = async (journeyId: string): Promise<MutationResult> => {
    const ref = doc(this.ctx.db, 'journeys', journeyId);

    await runTransaction(this.ctx.db, async (tx) => {
      const snap = await tx.get(ref);

      if (!snap.exists()) {
        return;
      }

      const ownerId = snap.data().userId as string;
      tx.delete(ref);
      tx.update(doc(this.ctx.db, 'users', ownerId), { journeysCount: increment(-1) });
    });

    return { success: true };
  };

  // ----- Social -----
  public getFollowers = async (userId: string): Promise<StoredUser[]> => {
    const q = query(collection(this.ctx.db, 'follows'), where('followingId', '==', userId));
    const snap = await getDocs(q);
    const followerIds = snap.docs.map((d) => d.data().followerId as string);
    return this.fetchUsers(followerIds);
  };

  public getFollowing = async (userId: string): Promise<StoredUser[]> => {
    const q = query(collection(this.ctx.db, 'follows'), where('followerId', '==', userId));
    const snap = await getDocs(q);
    const followingIds = snap.docs.map((d) => d.data().followingId as string);
    return this.fetchUsers(followingIds);
  };

  public getRelationship = async (userId: string): Promise<UserRelationship> => {
    const me = requireUid(this.ctx);
    const [following, followedBy, target] = await Promise.all([
      getDoc(doc(this.ctx.db, 'follows', followId(me, userId))),
      getDoc(doc(this.ctx.db, 'follows', followId(userId, me))),
      getDoc(doc(this.ctx.db, 'users', userId)),
    ]);

    const targetData = target.exists() ? target.data() : null;

    return {
      userId,
      isFollowing: following.exists(),
      isFollowedBy: followedBy.exists(),
      followersCount: (targetData?.followersCount as number) ?? 0,
      followingCount: (targetData?.followingCount as number) ?? 0,
    };
  };

  public followUser = async (userId: string, targetUserId: string): Promise<MutationResult> => {
    if (userId === targetUserId) {
      throw new Error('Cannot follow yourself');
    }

    const ref = doc(this.ctx.db, 'follows', followId(userId, targetUserId));

    await runTransaction(this.ctx.db, async (tx) => {
      const existing = await tx.get(ref);

      if (existing.exists()) {
        return;
      }

      tx.set(ref, { followerId: userId, followingId: targetUserId, createdAt: new Date() });
      tx.update(doc(this.ctx.db, 'users', userId), { followingCount: increment(1) });
      tx.update(doc(this.ctx.db, 'users', targetUserId), { followersCount: increment(1) });
    });

    return { success: true };
  };

  public unfollowUser = async (userId: string, targetUserId: string): Promise<MutationResult> => {
    const ref = doc(this.ctx.db, 'follows', followId(userId, targetUserId));

    await runTransaction(this.ctx.db, async (tx) => {
      const existing = await tx.get(ref);

      if (!existing.exists()) {
        return;
      }

      tx.delete(ref);
      tx.update(doc(this.ctx.db, 'users', userId), { followingCount: increment(-1) });
      tx.update(doc(this.ctx.db, 'users', targetUserId), { followersCount: increment(-1) });
    });

    return { success: true };
  };

  private fetchUsers = async (ids: string[]): Promise<StoredUser[]> => {
    const snaps = await Promise.all(ids.map((id) => getDoc(doc(this.ctx.db, 'users', id))));
    return snaps.map((s) => snapshotToEntity<StoredUser>(s)).filter((u): u is StoredUser => u !== null);
  };
}

export default FirestoreProfileController;
