/**
 * FeedService - Service for feed-related operations
 *
 * Uses ApiClientManager's shared FeedController to ensure
 * auth handlers are properly configured.
 */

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

  /**
   * Normalize a feed controller response to a post array and hydrate authors.
   */
  private async toEnrichedPosts(response: any): Promise<Post[]> {
    const posts =
      response && (response.posts || response.items)
        ? response.posts || response.items
        : Array.isArray(response)
          ? response
          : [];

    const enriched = await enrichPostsWithAuthors(posts, (id) =>
      this.apiClientManager.profileController.getUserProfile(id),
    );

    return enriched as Post[];
  }

  async getHomeFeed(page: number = 1, limit: number = 20): Promise<Post[]> {
    try {
      const response = (await this.feedController.getHomeFeed(page, limit)) as any;
      return this.toEnrichedPosts(response);
    } catch (error: any) {
      console.error('[FeedService] Failed to fetch home feed:', error);
      throw error;
    }
  }

  async getJourneyTimeline(goalId: string, page: number = 1, limit: number = 20): Promise<Post[]> {
    try {
      const response = (await this.feedController.getJourneyTimeline(goalId, page, limit)) as any;
      return this.toEnrichedPosts(response);
    } catch (error) {
      console.error('[FeedService] Failed to fetch journey timeline:', error);
      return [];
    }
  }

  async getUserFeed(userId: string, page: number = 1, limit: number = 20): Promise<Post[]> {
    try {
      const response = (await this.feedController.getUserFeed(userId, page, limit)) as any;
      return this.toEnrichedPosts(response);
    } catch (error) {
      console.error('[FeedService] Failed to fetch user feed:', error);
      return [];
    }
  }

  async getHashtagFeed(hashtag: string, page: number = 1, limit: number = 20): Promise<Post[]> {
    try {
      const response = (await this.feedController.getHashtagFeed(hashtag, page, limit)) as any;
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
