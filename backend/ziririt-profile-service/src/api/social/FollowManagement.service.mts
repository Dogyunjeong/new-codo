import { Types } from 'mongoose';
import { type UserDoc } from '@base/server-services';
import { FollowModel } from '../../models/Follow.model.mts';
import { ProfileModel } from '../../models/Profile.model.mts';

// Preserves the public user shape returned by the old SQL queries, which
// selected raw columns (id, email, display_name, avatar_url, is_verified, created_at).
export interface FollowUser {
  id: string;
  email: string;
  display_name: string;
  avatar_url?: string;
  is_verified: boolean;
  created_at: Date;
}

export interface FollowResponse {
  success: boolean;
  isFollowing: boolean;
}

export interface RelationshipResponse {
  isFollowing: boolean;
  isFollowedBy: boolean;
}

const toFollowUser = (user: UserDoc): FollowUser => ({
  id: user._id!.toString(),
  email: user.email,
  display_name: user.displayName ?? '',
  avatar_url: user.photoUrl,
  is_verified: user.emailVerified,
  created_at: user.createdAt,
});

export class FollowManagementService {
  async followUser(followerId: string, followingId: string): Promise<FollowResponse> {
    if (followerId === followingId) {
      throw new Error('Cannot follow yourself');
    }

    try {
      const result = await FollowModel.updateOne(
        { followerId, followingId },
        { $setOnInsert: { followerId, followingId } },
        { upsert: true }
      ).exec();

      // upsertedCount > 0 means a new follow relationship was created.
      if (result.upsertedCount > 0) {
        await this.updateFollowCounts(followingId, followerId);
      }

      return { success: true, isFollowing: true };
    } catch (error) {
      console.error('Error following user:', error);
      throw new Error('Failed to follow user');
    }
  }

  async unfollowUser(followerId: string, followingId: string): Promise<FollowResponse> {
    if (followerId === followingId) {
      throw new Error('Cannot unfollow yourself');
    }

    try {
      const result = await FollowModel.deleteOne({ followerId, followingId }).exec();

      if (result.deletedCount > 0) {
        await this.updateFollowCounts(followingId, followerId);
      }

      return { success: true, isFollowing: false };
    } catch (error) {
      console.error('Error unfollowing user:', error);
      throw new Error('Failed to unfollow user');
    }
  }

  async getFollowers(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<FollowUser[]> {
    if (!Types.ObjectId.isValid(userId)) {
      return [];
    }

    const offset = (page - 1) * limit;

    const follows = await FollowModel.find({ followingId: userId })
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .populate<{ followerId: UserDoc }>('followerId')
      .exec();

    return follows
      .map((follow) => follow.followerId)
      .filter((user): user is UserDoc => Boolean(user))
      .map(toFollowUser);
  }

  async getFollowing(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<FollowUser[]> {
    if (!Types.ObjectId.isValid(userId)) {
      return [];
    }

    const offset = (page - 1) * limit;

    const follows = await FollowModel.find({ followerId: userId })
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .populate<{ followingId: UserDoc }>('followingId')
      .exec();

    return follows
      .map((follow) => follow.followingId)
      .filter((user): user is UserDoc => Boolean(user))
      .map(toFollowUser);
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    const exists = await FollowModel.exists({ followerId, followingId }).exec();

    return Boolean(exists);
  }

  async getRelationship(userId: string, targetUserId: string): Promise<RelationshipResponse> {
    const [following, followedBy] = await Promise.all([
      FollowModel.exists({ followerId: userId, followingId: targetUserId }).exec(),
      FollowModel.exists({ followerId: targetUserId, followingId: userId }).exec(),
    ]);

    return {
      isFollowing: Boolean(following),
      isFollowedBy: Boolean(followedBy),
    };
  }

  private async updateFollowCounts(followingId: string, followerId: string): Promise<void> {
    const [followersCount, followingCount] = await Promise.all([
      FollowModel.countDocuments({ followingId }).exec(),
      FollowModel.countDocuments({ followerId }).exec(),
    ]);

    await Promise.all([
      // Update followers count for the followed user
      ProfileModel.updateOne({ userId: followingId }, { $set: { followersCount } }).exec(),
      // Update following count for the follower
      ProfileModel.updateOne({ userId: followerId }, { $set: { followingCount } }).exec(),
    ]);
  }
}
