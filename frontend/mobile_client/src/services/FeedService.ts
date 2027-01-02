import type {
  CommunityId,
  JourneyCategory,
  JourneySummary,
  PostSource,
  StepDetails,
  StepPage,
  StepStoryPage,
  UserSummary,
} from '@base/shared-types';
import { ApiClientManager } from './api/ApiClientManager';

/** The feeds of Home and Discover, and the search. */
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

  /**
   * For Home: the newest step of each journey. Within one page a journey appears once; a
   * later page can hold an older step of it, so leave out journeys that are already shown.
   */
  async getForYouStories(cursor?: string): Promise<StepStoryPage> {
    return this.feedController.getForYouStories(cursor);
  }

  async getFollowingStories(cursor?: string): Promise<StepStoryPage> {
    return this.feedController.getFollowingStories(cursor);
  }

  /** For Home's category filters: also the newest step of each journey. */
  async getCategoryStories(category: JourneyCategory, cursor?: string): Promise<StepStoryPage> {
    return this.feedController.getCategoryStories(category, cursor);
  }

  async getCategoryFeed(category: JourneyCategory, cursor?: string): Promise<StepPage> {
    return this.feedController.getCategoryFeed(category, cursor);
  }

  /** Steps of the journeys in a community, newest first. */
  async getCommunitySteps(communityId: CommunityId, cursor?: string): Promise<StepPage> {
    return this.feedController.getCommunitySteps(communityId, cursor);
  }

  /** Steps that were shared from a partner app, newest first; all languages without a filter. */
  async getPartnerAppSteps(
    source: PostSource,
    filter: { learningLanguage?: string },
    cursor?: string,
  ): Promise<StepPage> {
    return this.feedController.getPartnerAppSteps(source, filter, cursor);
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
