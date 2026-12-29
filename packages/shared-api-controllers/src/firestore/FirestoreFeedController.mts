import { orderBy } from 'firebase/firestore';
import { fetchCategoryFeed, fetchCategoryStories } from './categoryFeed.mts';
import { FirestoreBaseController } from './FirestoreContext.mts';
import { fetchFollowingFeed, fetchFollowingStories } from './followingFeed.mts';
import { fetchForYouFeed, fetchForYouStories } from './forYouFeed.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { fetchVisiblePosts, onlyPublicPosts } from './postQueries.mts';
import { fetchPublicJourneys } from './publicJourneys.mts';
import { searchByText, type SearchMatches } from './search.mts';
import { buildStepDetails } from './stepDetails.mts';
import type {
  JourneyCategory,
  JourneySummary,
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
   * For Home: the for-you feed with only the newest step of each journey in a page. A later
   * page can hold an older step of the same journey.
   */
  public getForYouStories = async (cursor?: string): Promise<StepStoryPage> =>
    fetchForYouStories(this.ctx, cursor);

  /** For Home: the following feed, also with one step per journey in a page. */
  public getFollowingStories = async (cursor?: string): Promise<StepStoryPage> =>
    fetchFollowingStories(this.ctx, cursor);

  /** For Home: the steps of one category, also with one step per journey in a page. */
  public getCategoryStories = async (
    category: JourneyCategory,
    cursor?: string,
  ): Promise<StepStoryPage> => fetchCategoryStories(this.ctx, category, cursor);

  /** Newest public steps; within a page, the user's interests come first. */
  public getForYouFeed = async (cursor?: string): Promise<StepPage> =>
    fetchForYouFeed(this.ctx, cursor);

  public getFollowingFeed = async (cursor?: string): Promise<StepPage> =>
    fetchFollowingFeed(this.ctx, cursor);

  public getCategoryFeed = async (category: JourneyCategory, cursor?: string): Promise<StepPage> =>
    fetchCategoryFeed(this.ctx, category, cursor);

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
