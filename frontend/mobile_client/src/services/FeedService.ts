/**
 * FeedService - Service for feed-related operations
 *
 * Uses ApiClientManager's shared FeedController to ensure
 * auth handlers are properly configured.
 */

import type {
  JourneyCategory,
  JourneySummary,
  StepDetails,
  StepPage,
  UserSummary,
} from '@base/shared-types';
import { ApiClientManager } from './api/ApiClientManager';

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
}
