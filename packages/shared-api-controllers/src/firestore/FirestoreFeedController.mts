import { orderBy, where } from 'firebase/firestore';
import { FirestoreBaseController } from './FirestoreContext.mts';
import { fetchFollowingFeed } from './followingFeed.mts';
import { fetchForYouFeed } from './forYouFeed.mts';
import { getHiddenUserIds, toVisiblePosts } from './hiddenUsers.mts';
import { rankForHome, takePage } from './numberedPages.mts';
import {
  fetchPosts,
  fetchPostsByJourney,
  fetchPostsByUser,
  fetchVisiblePosts,
  newestPostsFirst,
  onlyPublicPosts,
  publicPostsWithHashtag,
} from './postQueries.mts';
import { fetchPublicJourneys } from './publicJourneys.mts';
import { fetchPublicPostPage, toStepPage } from './publicStepPages.mts';
import { searchByText, type SearchMatches } from './search.mts';
import { buildStepDetails } from './stepDetails.mts';
import { withoutQuotesOfDeletedAccounts } from './stepQuotes.mts';
import type {
  JourneyCategory,
  JourneySummary,
  ProgressPost,
  StepDetails,
  StepPage,
} from './types.mts';

const EXPLORE_LIMIT = 10;

/**
 * Feeds, explore and search. Everything here shows public steps only, and
 * nothing of people hidden by a block.
 */
export class FirestoreFeedController extends FirestoreBaseController {
  // ----- Feeds, one page at a time -----

  /** Newest public steps; within a page, the user's interests come first. */
  public getForYouFeed = async (cursor?: string): Promise<StepPage> =>
    fetchForYouFeed(this.ctx, cursor);

  public getFollowingFeed = async (cursor?: string): Promise<StepPage> =>
    fetchFollowingFeed(this.ctx, cursor);

  public getCategoryFeed = async (
    category: JourneyCategory,
    cursor?: string,
  ): Promise<StepPage> => {
    const posts = await fetchPublicPostPage(
      this.ctx,
      await getHiddenUserIds(this.ctx),
      cursor,
      where('journeyCategory', '==', category),
    );
    return toStepPage(this.ctx, posts);
  };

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

  // ----- Page-numbered feeds, used by the old screens -----

  public getHomeFeed = async (page = 1, pageSize = 20): Promise<{ posts: ProgressPost[] }> => {
    const posts = await fetchVisiblePosts(
      this.ctx,
      await getHiddenUserIds(this.ctx),
      page * pageSize,
      onlyPublicPosts,
      ...newestPostsFirst,
    );
    return this.toNumberedPage(rankForHome(posts, this.ctx.getCurrentUid()), page, pageSize);
  };

  public getJourneyTimeline = async (
    journeyId: string,
    page = 1,
    pageSize = 20,
  ): Promise<{ posts: ProgressPost[] }> =>
    this.toNumberedPage(await fetchPostsByJourney(this.ctx, journeyId), page, pageSize);

  public getUserFeed = async (
    userId: string,
    page = 1,
    pageSize = 20,
  ): Promise<{ posts: ProgressPost[] }> =>
    this.toNumberedPage(await fetchPostsByUser(this.ctx, userId), page, pageSize);

  public getHashtagFeed = async (
    hashtag: string,
    page = 1,
    pageSize = 20,
  ): Promise<{ posts: ProgressPost[] }> => {
    const [posts, hiddenUserIds] = await Promise.all([
      fetchPosts(this.ctx, ...publicPostsWithHashtag(hashtag)),
      getHiddenUserIds(this.ctx),
    ]);
    return this.toNumberedPage(toVisiblePosts(posts, hiddenUserIds), page, pageSize);
  };

  // Serverless: nothing to invalidate, queries are always live.
  public refreshFeed = async (): Promise<{ success: boolean }> => ({ success: true });

  private toNumberedPage = async (
    posts: ProgressPost[],
    page: number,
    pageSize: number,
  ): Promise<{ posts: ProgressPost[] }> => ({
    posts: await withoutQuotesOfDeletedAccounts(this.ctx, takePage(posts, page, pageSize)),
  });
}

export default FirestoreFeedController;
