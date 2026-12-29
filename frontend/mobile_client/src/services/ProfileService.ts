/**
 * ProfileService - Service for profile and journey-related operations
 *
 * Uses ApiClientManager's shared ProfileController to ensure
 * auth handlers are properly configured.
 */

import { ApiClientManager } from './api/ApiClientManager';
import { journeyChangeChannel } from './journeyChanges';
import type {
  CreateJourneyRequest,
  Journey,
  JourneySummary,
  OwnJourney,
  UpdateJourneyRequest,
  UserProfile,
  UserRelationship,
  UserSummary,
  UsernameCheck,
} from '@base/shared-types';

export interface UpdateOwnProfileInput {
  /** Leave out when it did not change: people without a name are shown by their username. */
  displayName?: string;
  bio: string;
  interests: string[];
  /** A new photo from the phone. Leave out to keep the current one. */
  localAvatarUri?: string;
}

export class ProfileService {
  private static instance: ProfileService;
  private apiClientManager: ApiClientManager;

  private constructor() {
    this.apiClientManager = ApiClientManager.getInstance();
  }

  static getInstance(): ProfileService {
    if (!ProfileService.instance) {
      ProfileService.instance = new ProfileService();
    }
    return ProfileService.instance;
  }

  private get profileController() {
    return this.apiClientManager.profileController;
  }

  private get usernameController() {
    return this.apiClientManager.usernameController;
  }

  // ----- Profile -----

  /** Null when the user does not exist. */
  async getProfile(userId: string): Promise<UserProfile | null> {
    return this.profileController.getProfile(userId);
  }

  async updateOwnProfile({
    localAvatarUri,
    ...profile
  }: UpdateOwnProfileInput): Promise<UserProfile> {
    if (!localAvatarUri) {
      return this.profileController.updateOwnProfile(profile);
    }

    const { mediaController } = this.apiClientManager;
    const avatar = await mediaController.uploadPhoto(localAvatarUri);

    try {
      return await this.profileController.updateOwnProfile({
        ...profile,
        avatarUrl: avatar.originalUrl,
      });
    } catch (error) {
      // Not awaited: without a connection it would only hold back the error.
      void mediaController.deletePhotos([avatar]);
      throw error;
    }
  }

  // ----- Username -----

  /** A made-up name that is free now. It is not held until it is chosen. */
  async suggestUsername(): Promise<string> {
    return this.usernameController.suggestUsername();
  }

  /** Works signed out too. */
  async checkUsername(text: string): Promise<UsernameCheck> {
    return this.usernameController.checkUsername(text);
  }

  /**
   * Also call it when the user keeps the name they have. Returns the name as it is
   * stored. Throws a UsernameError when it is taken, reserved or invalid.
   */
  async chooseUsername(text: string): Promise<string> {
    return this.usernameController.chooseUsername(text);
  }

  // ----- Journeys -----

  /** Newest first. Holds private journeys only for the signed-in user. */
  async getJourneySummaries(userId: string): Promise<JourneySummary[]> {
    return this.profileController.getJourneySummaries(userId);
  }

  /** For My Journeys: the one with the latest step first, those without steps last. */
  async getOwnJourneys(): Promise<OwnJourney[]> {
    return this.profileController.getOwnJourneys();
  }

  /** Null when the journey no longer exists. */
  async getJourneySummary(journeyId: string): Promise<JourneySummary | null> {
    return this.profileController.getJourneySummary(journeyId);
  }

  async createJourney(journeyData: CreateJourneyRequest): Promise<Journey> {
    const { journey } = await this.profileController.createJourney(journeyData);
    return journey;
  }

  async updateJourney(journeyId: string, updates: UpdateJourneyRequest): Promise<Journey> {
    const { journey } = await this.profileController.updateJourney(journeyId, updates);

    if (!journey) {
      throw new Error('Journey not found');
    }

    journeyChangeChannel.publish(journeyId);
    return journey;
  }

  /** False when the journey could not be deleted. */
  async deleteJourney(journeyId: string): Promise<boolean> {
    try {
      await this.profileController.deleteJourney(journeyId);
      journeyChangeChannel.publish(journeyId);
      return true;
    } catch (error) {
      console.error('[ProfileService] Failed to delete journey:', error);
      return false;
    }
  }

  // ----- Following -----

  async getFollowers(userId: string): Promise<UserSummary[]> {
    return this.profileController.getFollowers(userId);
  }

  async getFollowing(userId: string): Promise<UserSummary[]> {
    return this.profileController.getFollowing(userId);
  }

  async getRelationship(userId: string): Promise<UserRelationship> {
    return this.profileController.getRelationship(userId);
  }

  async followUser(userId: string): Promise<void> {
    return this.profileController.followUser(userId);
  }

  async unfollowUser(userId: string): Promise<void> {
    return this.profileController.unfollowUser(userId);
  }
}
