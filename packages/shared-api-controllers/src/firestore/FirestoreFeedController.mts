import { orderBy } from 'firebase/firestore';
import { fetchCategoryFeed, fetchCategoryStories } from './categoryFeed.mts';
import { fetchCommunitySteps, fetchPartnerAppSteps } from './communityFeeds.mts';
import { FirestoreBaseController } from './FirestoreContext.mts';
import { fetchFollowingStories } from './followingFeed.mts';
import { fetchForYouStories } from './forYouFeed.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { fetchVisiblePosts, onlyPublicPosts } from './postQueries.mts';
import { fetchPublicJourneys } from './publicJourneys.mts';
import { searchByText, type SearchMatches } from './search.mts';
import { buildStepDetails } from './stepDetails.mts';
import type {
  CommunityId,
  JourneyCategory,
  JourneySummary,
  PartnerAppStepFilter,
  PostSource,
  StepDetails,
  StepPage,
  StepStoryPage,
} from './types.mts';

const EXPLORE_LIMIT = 10;

/**
 * Feeds, explore and search. They list public steps only, and nothing of people hidden by
 * a block. That also goes for the `journeySteps` of a story from the reader's own journey.
 */
export class FirestoreFeedController extends FirestoreBaseController {
  // ----- Feeds, one page at a time -----

  /**
   * For Home: the newest public step of each journey in a page; within a page, the user's
   * interests come first. A later page can hold an older step of the same journey.
   */
  public getForYouStories = async (cursor?: string): Promise<StepStoryPage> =>
    fetchForYouStories(this.ctx, cursor);

  /** For Home: steps of the people the user follows, also with one step per journey in a page. */
  public getFollowingStories = async (cursor?: string): Promise<StepStoryPage> =>
    fetchFollowingStories(this.ctx, cursor);

  /** For Home: the steps of one category, also with one step per journey in a page. */
  public getCategoryStories = async (
    category: JourneyCategory,
    cursor?: string,
  ): Promise<StepStoryPage> => fetchCategoryStories(this.ctx, category, cursor);

  /** For Discover: every new public step of one category. */
  public getCategoryFeed = async (category: JourneyCategory, cursor?: string): Promise<StepPage> =>
    fetchCategoryFeed(this.ctx, category, cursor);

  /** For a community page: every new public step of its journeys. */
  public getCommunitySteps = async (communityId: CommunityId, cursor?: string): Promise<StepPage> =>
    fetchCommunitySteps(this.ctx, communityId, cursor);

  /** For the page of a partner app: every new public step that was shared from it. */
  public getPartnerAppSteps = async (
    source: PostSource,
    filter: PartnerAppStepFilter = {},
    cursor?: string,
  ): Promise<StepPage> => fetchPartnerAppSteps(this.ctx, source, filter, cursor);

  // ----- Discovering -----

  /** The most liked steps, and the journeys with the latest steps. */
  public getExplore = async (): Promise<{
    popularSteps: StepDetails[];
    journeys: JourneySummary[];
  }> => {
    const hiddenUserIds = await getHiddenUserIds(this.ctx);
    const [popularPosts, journeys] = await Promise.all([
      fetchVisiblePosts(
        this.ctx,
        hiddenUserIds,
        EXPLORE_LIMIT,
        onlyPublicPosts,
        orderBy('likesCount', 'desc'),
        orderBy('createdAt', 'desc'),
      ),
      fetchPublicJourneys(this.ctx, hiddenUserIds, EXPLORE_LIMIT, orderBy('lastStepAt', 'desc')),
    ]);

    return { popularSteps: await buildStepDetails(this.ctx, popularPosts), journeys };
  };

  /** Finds names and journey titles that start with the text, and steps by hashtag. */
  public search = async (text: string): Promise<SearchMatches> => searchByText(this.ctx, text);
}

export default FirestoreFeedController;
