/**
 * FeedService - Service for feed-related operations
 *
 * Uses ApiClientManager's shared FeedController to ensure
 * auth handlers are properly configured.
 */

import type {
  JourneyCategory,
  JourneySummary,
  ProgressPost,
  StepDetails,
  StepPage,
  UserSummary,
} from '@base/shared-types';
import { ApiClientManager } from './api/ApiClientManager';
import { Post } from './post/types';
import { enrichPostsWithAuthors } from '../utils/enrichPosts';

export class FeedService {
  private static instance: FeedService;
  private apiClientManager: ApiClientManager;

  private constructor() {
    this.apiClientManager = ApiClientManager.getInstance();
  }

  static getInstance(): FeedService {
    if (!FeedService.instance) {
      FeedService.instance = new FeedService();
    }
    return FeedService.instance;
  }

  private get feedController() {
    return this.apiClientManager.feedController;
  }

  // ----- Feeds, one page at a time. Pass the last nextCursor to load more. -----

  async getForYouFeed(cursor?: string): Promise<StepPage> {
    return this.feedController.getForYouFeed(cursor);
  }

  async getFollowingFeed(cursor?: string): Promise<StepPage> {
    return this.feedController.getFollowingFeed(cursor);
  }

  async getCategoryFeed(category: JourneyCategory, cursor?: string): Promise<StepPage> {
    return this.feedController.getCategoryFeed(category, cursor);
  }

  // ----- Discovering -----

  async getExplore(): Promise<{ popularSteps: StepDetails[]; journeys: JourneySummary[] }> {
    return this.feedController.getExplore();
  }

  async search(
    text: string,
  ): Promise<{ users: UserSummary[]; journeys: JourneySummary[]; steps: StepDetails[] }> {
    return this.feedController.search(text);
  }

  // ----- Old screens only: remove together with them -----

  private async toEnrichedPosts(response: { posts: ProgressPost[] }): Promise<Post[]> {
    const enriched = await enrichPostsWithAuthors(response.posts, (id) =>
      this.apiClientManager.profileController.getUserProfile(id),
    );

    return enriched as unknown as Post[];
  }

  async getHomeFeed(page: number = 1, limit: number = 20): Promise<Post[]> {
    try {
      const response = await this.feedController.getHomeFeed(page, limit);
      return this.toEnrichedPosts(response);
    } catch (error: any) {
      console.error('[FeedService] Failed to fetch home feed:', error);
      throw error;
    }
  }

  async getJourneyTimeline(goalId: string, page: number = 1, limit: number = 20): Promise<Post[]> {
    try {
      const response = await this.feedController.getJourneyTimeline(goalId, page, limit);
      return this.toEnrichedPosts(response);
    } catch (error) {
      console.error('[FeedService] Failed to fetch journey timeline:', error);
      return [];
    }
  }

  async getUserFeed(userId: string, page: number = 1, limit: number = 20): Promise<Post[]> {
    try {
      const response = await this.feedController.getUserFeed(userId, page, limit);
      return this.toEnrichedPosts(response);
    } catch (error) {
      console.error('[FeedService] Failed to fetch user feed:', error);
      return [];
    }
  }

  async getHashtagFeed(hashtag: string, page: number = 1, limit: number = 20): Promise<Post[]> {
    try {
      const response = await this.feedController.getHashtagFeed(hashtag, page, limit);
      return this.toEnrichedPosts(response);
    } catch (error) {
      console.error('[FeedService] Failed to fetch hashtag feed:', error);
      return [];
    }
  }

  async refreshFeed(): Promise<void> {
    try {
      await this.feedController.refreshFeed();
    } catch (error) {
      console.error('[FeedService] Failed to refresh feed:', error);
    }
  }

  setAccessToken(token: string): void {
    this.feedController.setAccessToken(token);
  }
}
