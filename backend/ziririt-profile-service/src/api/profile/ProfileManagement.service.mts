import { Types } from 'mongoose';
import { type UserDoc } from '@base/server-services';
import { ProfileModel, type ProfileDoc } from '../../models/Profile.model.mts';
import {
  FollowManagementService,
  type FollowUser,
} from '../social/FollowManagement.service.mts';

export interface Profile {
  userId: string;
  bio?: string;
  isPrivate: boolean;
  followersCount: number;
  followingCount: number;
  stepsCount: number;
  journeysCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateProfileData {
  bio?: string;
  isPrivate?: boolean;
}

export interface CreateProfileData {
  bio?: string;
  isPrivate?: boolean;
}

export interface ProfileWithUser extends Profile {
  email: string;
  displayName: string;
  avatarUrl?: string;
  isVerified: boolean;
  userCreatedAt: Date;
  lastLoginAt?: Date;
}

const toProfile = (doc: ProfileDoc): Profile => ({
  userId: doc.userId.toString(),
  bio: doc.bio,
  isPrivate: doc.isPrivate,
  followersCount: doc.followersCount,
  followingCount: doc.followingCount,
  stepsCount: doc.stepsCount,
  journeysCount: doc.journeysCount,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

export class ProfileManagementService {
  private followService = new FollowManagementService();

  async getProfile(userId: string, viewerId?: string): Promise<ProfileWithUser | null> {
    if (!Types.ObjectId.isValid(userId)) {
      return null;
    }

    // Replaces the old `JOIN users u ON p.user_id = u.id` via populate on the
    // `userId` ref to the shared User model.
    const profile = await ProfileModel.findOne({ userId })
      .populate<{ userId: UserDoc }>('userId')
      .exec();

    if (!profile) {
      return null;
    }

    const user = profile.userId;

    if (!user) {
      return null;
    }

    const profileWithUser: ProfileWithUser = {
      userId: user._id!.toString(),
      bio: profile.bio,
      isPrivate: profile.isPrivate,
      followersCount: profile.followersCount,
      followingCount: profile.followingCount,
      stepsCount: profile.stepsCount,
      journeysCount: profile.journeysCount,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
      email: user.email,
      displayName: user.displayName ?? '',
      avatarUrl: user.photoUrl,
      isVerified: user.emailVerified,
      userCreatedAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
    };

    // Check privacy permissions
    if (profileWithUser.isPrivate && viewerId !== userId) {
      // Return limited public info for private profiles
      return {
        ...profileWithUser,
        bio: undefined,
        followingCount: 0, // Hide following count for private profiles
        stepsCount: 0, // Hide steps count for private profiles
        journeysCount: 0, // Hide journeys count for private profiles
      };
    }

    return profileWithUser;
  }

  async updateProfile(userId: string, updates: UpdateProfileData): Promise<Profile> {
    const updateFields: Partial<Pick<ProfileDoc, 'bio' | 'isPrivate'>> = {};

    if (updates.bio !== undefined) {
      updateFields.bio = updates.bio;
    }

    if (updates.isPrivate !== undefined) {
      updateFields.isPrivate = updates.isPrivate;
    }

    if (Object.keys(updateFields).length === 0) {
      throw new Error('No fields to update');
    }

    const updated = await ProfileModel.findOneAndUpdate(
      { userId },
      { $set: updateFields },
      { new: true }
    ).exec();

    if (!updated) {
      throw new Error('Profile not found');
    }

    return toProfile(updated);
  }

  async createProfile(userId: string, data: CreateProfileData = {}): Promise<Profile> {
    const created = await ProfileModel.create({
      userId,
      bio: data.bio ?? '',
      isPrivate: data.isPrivate ?? false,
    });

    return toProfile(created);
  }

  async ensureProfileExists(userId: string): Promise<Profile> {
    const existing = await ProfileModel.findOne({ userId }).exec();

    if (existing) {
      return toProfile(existing);
    }

    return this.createProfile(userId);
  }

  async getFollowers(userId: string, page: number = 1, limit: number = 20): Promise<FollowUser[]> {
    return this.followService.getFollowers(userId, page, limit);
  }

  async getFollowing(userId: string, page: number = 1, limit: number = 20): Promise<FollowUser[]> {
    return this.followService.getFollowing(userId, page, limit);
  }
}
