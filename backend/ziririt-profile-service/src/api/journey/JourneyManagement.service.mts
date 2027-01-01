import { Types } from 'mongoose';
import { type UserDoc } from '@base/server-services';
import { JourneyModel, type JourneyDoc } from '../../models/Journey.model.mts';
import { ProfileModel } from '../../models/Profile.model.mts';

export interface Goal {
  id: string;
  userId: string;
  title: string;
  description?: string;
  isPrivate: boolean;
  stepsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface GoalWithUser extends Goal {
  userDisplayName: string;
}

export interface CreateJourneyData {
  title: string;
  description?: string;
  isPrivate?: boolean;
}

export interface UpdateJourneyData {
  title?: string;
  description?: string;
  isPrivate?: boolean;
}

const toGoal = (doc: JourneyDoc): Goal => ({
  id: doc._id!.toString(),
  userId: doc.userId.toString(),
  title: doc.title,
  description: doc.description,
  isPrivate: doc.isPrivate,
  stepsCount: doc.stepsCount,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

export class JourneyManagementService {
  async createJourney(userId: string, goalData: CreateJourneyData): Promise<Goal> {
    const { title, description, isPrivate = false } = goalData;

    const created = await JourneyModel.create({
      userId,
      title,
      description,
      isPrivate,
    });

    // Update journeys count in profile
    await this.updateJourneysCount(userId);

    return toGoal(created);
  }

  async getUserJourneys(userId: string, viewerId?: string): Promise<Goal[]> {
    if (!Types.ObjectId.isValid(userId)) {
      return [];
    }

    const filter: Record<string, unknown> = { userId };

    // If viewer is not the owner, only show public journeys
    if (viewerId !== userId) {
      filter.isPrivate = false;
    }

    const journeys = await JourneyModel.find(filter).sort({ createdAt: -1 }).exec();

    return journeys.map(toGoal);
  }

  async updateJourney(
    goalId: string,
    userId: string,
    updates: UpdateJourneyData
  ): Promise<Goal> {
    const updateFields: Partial<Pick<JourneyDoc, 'title' | 'description' | 'isPrivate'>> = {};

    if (updates.title !== undefined) {
      updateFields.title = updates.title;
    }

    if (updates.description !== undefined) {
      updateFields.description = updates.description;
    }

    if (updates.isPrivate !== undefined) {
      updateFields.isPrivate = updates.isPrivate;
    }

    if (Object.keys(updateFields).length === 0) {
      throw new Error('No fields to update');
    }

    if (!Types.ObjectId.isValid(goalId)) {
      throw new Error('Goal not found or access denied');
    }

    const updated = await JourneyModel.findOneAndUpdate(
      { _id: goalId, userId },
      { $set: updateFields },
      { new: true }
    ).exec();

    if (!updated) {
      throw new Error('Goal not found or access denied');
    }

    return toGoal(updated);
  }

  async deleteJourney(goalId: string, userId: string): Promise<void> {
    if (!Types.ObjectId.isValid(goalId)) {
      throw new Error('Goal not found or access denied');
    }

    const result = await JourneyModel.deleteOne({ _id: goalId, userId }).exec();

    if (result.deletedCount === 0) {
      throw new Error('Goal not found or access denied');
    }

    // Update journeys count in profile
    await this.updateJourneysCount(userId);
  }

  async getJourneyById(goalId: string, viewerId?: string): Promise<GoalWithUser | null> {
    if (!Types.ObjectId.isValid(goalId)) {
      return null;
    }

    // Replaces the old `JOIN users u ON j.user_id = u.id` via populate on the
    // `userId` ref to the shared User model.
    const journey = await JourneyModel.findById(goalId)
      .populate<{ userId: UserDoc }>('userId')
      .exec();

    if (!journey) {
      return null;
    }

    const user = journey.userId;

    if (!user) {
      return null;
    }

    const ownerId = user._id!.toString();

    // Check privacy permissions
    if (journey.isPrivate && viewerId !== ownerId) {
      return null;
    }

    return {
      id: journey._id!.toString(),
      userId: ownerId,
      title: journey.title,
      description: journey.description,
      isPrivate: journey.isPrivate,
      stepsCount: journey.stepsCount,
      createdAt: journey.createdAt,
      updatedAt: journey.updatedAt,
      userDisplayName: user.displayName ?? '',
    };
  }

  private async updateJourneysCount(userId: string): Promise<void> {
    const journeysCount = await JourneyModel.countDocuments({ userId }).exec();

    await ProfileModel.updateOne({ userId }, { $set: { journeysCount } }).exec();
  }
}
