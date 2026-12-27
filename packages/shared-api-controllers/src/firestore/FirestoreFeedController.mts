import {
  collection,
  doc,
  getDoc,
  getDocsFromServer,
  orderBy,
  query,
  where,
  type QueryConstraint,
} from 'firebase/firestore';
import { MAX_IN_FILTER_VALUES, splitIntoChunks } from './chunks.mts';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { getHiddenUserIds, toVisiblePosts } from './hiddenUsers.mts';
import { toJourneySummary } from './journeyMappers.mts';
import {
  fetchPosts,
  fetchPostsByJourney,
  fetchPostsByUser,
  fetchVisiblePosts,
  newestPostsFirst,
  onlyPublicPosts,
} from './postQueries.mts';
import { lastKeyWithPrefix, toHashtag, toSearchKey } from './searchText.mts';
import { buildStepDetails } from './stepDetails.mts';
import {
  afterCursor,
  compareNewestFirst,
  POSTS_TO_LOAD_PER_PAGE,
  toPostPage,
} from './stepPages.mts';
import { withoutQuotesOfDeletedAccounts } from './stepQuotes.mts';
import type {
  Journey,
  JourneyCategory,
  JourneySummary,
  ProgressPost,
  StepDetails,
  StepPage,
  StoredUser,
  UserSummary,
} from './types.mts';
import { toUserSummary } from './userMappers.mts';
import { fetchVisibleEntities } from './visibleEntities.mts';

const EXPLORE_LIMIT = 10;
const SEARCH_LIMIT = 20;
const OWN_WEIGHT = 1_000_000;
const MILESTONE_WEIGHT = 100_000;

/**
 * Feeds, explore and search. Everything here shows public steps only, and
 * nothing of people hidden by a block.
 */
export class FirestoreFeedController extends FirestoreBaseController {
  // ----- Feeds, one page at a time -----

  /** Newest public steps; within a page, the user's interests come first. */
  public getForYouFeed = async (cursor?: string): Promise<StepPage> => {
    const [hiddenUserIds, interests] = await Promise.all([
      getHiddenUserIds(this.ctx),
      this.getCurrentUserInterests(),
    ]);
    const posts = await this.fetchPublicPostPage(hiddenUserIds, cursor);
    const { posts: pagePosts, nextCursor } = toPostPage(posts);
    const isInteresting = (post: ProgressPost): boolean => interests.includes(post.journeyCategory);
    const rankedPosts = [
      ...pagePosts.filter(isInteresting),
      ...pagePosts.filter((post) => !isInteresting(post)),
    ];

    return { steps: await buildStepDetails(this.ctx, rankedPosts), nextCursor };
  };

  public getFollowingFeed = async (cursor?: string): Promise<StepPage> => {
    const uid = requireUid(this.ctx);
    const [follows, hiddenUserIds] = await Promise.all([
      getDocsFromServer(query(collection(this.ctx.db, 'follows'), where('followerId', '==', uid))),
      getHiddenUserIds(this.ctx),
    ]);
    const followingIds = follows.docs.map((follow) => follow.data().followingId as string);

    // One query takes 30 authors at most, so load a page per group and merge them.
    const postsPerGroup = await Promise.all(
      splitIntoChunks(followingIds, MAX_IN_FILTER_VALUES).map((followingIdChunk) =>
        this.fetchPublicPostPage(hiddenUserIds, cursor, where('userId', 'in', followingIdChunk)),
      ),
    );

    return this.toStepPage(postsPerGroup.flat().sort(compareNewestFirst));
  };

  public getCategoryFeed = async (
    category: JourneyCategory,
    cursor?: string,
  ): Promise<StepPage> => {
    const hiddenUserIds = await getHiddenUserIds(this.ctx);
    const posts = await this.fetchPublicPostPage(
      hiddenUserIds,
      cursor,
      where('journeyCategory', '==', category),
    );
    return this.toStepPage(posts);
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
      this.fetchPublicJourneys(hiddenUserIds, EXPLORE_LIMIT, orderBy('lastStepAt', 'desc')),
    ]);

    return { popularSteps: await buildStepDetails(this.ctx, popularPosts), journeys };
  };

  /** Finds names and journey titles that start with the text, and steps by hashtag. */
  public search = async (
    text: string,
  ): Promise<{ users: UserSummary[]; journeys: JourneySummary[]; steps: StepDetails[] }> => {
    const searchKey = toSearchKey(text).replace(/^[#@]+/, '');

    if (!searchKey) {
      return { users: [], journeys: [], steps: [] };
    }

    const hiddenUserIds = await getHiddenUserIds(this.ctx);
    const [users, journeys, posts] = await Promise.all([
      this.searchUsers(hiddenUserIds, searchKey),
      this.fetchPublicJourneys(
        hiddenUserIds,
        SEARCH_LIMIT,
        where('titleLower', '>=', searchKey),
        where('titleLower', '<=', lastKeyWithPrefix(searchKey)),
      ),
      fetchVisiblePosts(
        this.ctx,
        hiddenUserIds,
        SEARCH_LIMIT,
        ...this.hashtagConstraints(searchKey),
      ),
    ]);

    return { users, journeys, steps: await buildStepDetails(this.ctx, posts) };
  };

  // ----- Page-numbered feeds, used by the old screens -----

  public getHomeFeed = async (page = 1, pageSize = 20): Promise<{ posts: ProgressPost[] }> => {
    const posts = await fetchVisiblePosts(
      this.ctx,
      await getHiddenUserIds(this.ctx),
      page * pageSize,
      onlyPublicPosts,
      ...newestPostsFirst,
    );
    return this.toNumberedPage(this.rankForHome(posts), page, pageSize);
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
      fetchPosts(this.ctx, ...this.hashtagConstraints(hashtag)),
      getHiddenUserIds(this.ctx),
    ]);
    return this.toNumberedPage(toVisiblePosts(posts, hiddenUserIds), page, pageSize);
  };

  // Serverless: nothing to invalidate, queries are always live.
  public refreshFeed = async (): Promise<{ success: boolean }> => ({ success: true });

  // ----- Shared steps -----

  private fetchPublicPostPage = async (
    hiddenUserIds: Set<string>,
    cursor: string | undefined,
    ...filters: QueryConstraint[]
  ): Promise<ProgressPost[]> =>
    fetchVisiblePosts(
      this.ctx,
      hiddenUserIds,
      POSTS_TO_LOAD_PER_PAGE,
      onlyPublicPosts,
      ...filters,
      ...newestPostsFirst,
      ...afterCursor(cursor),
    );

  private toStepPage = async (posts: ProgressPost[]): Promise<StepPage> => {
    const { posts: pagePosts, nextCursor } = toPostPage(posts);
    return { steps: await buildStepDetails(this.ctx, pagePosts), nextCursor };
  };

  private hashtagConstraints = (hashtag: string): QueryConstraint[] => [
    onlyPublicPosts,
    where('hashtags', 'array-contains', toHashtag(hashtag)),
    ...newestPostsFirst,
  ];

  private fetchPublicJourneys = async (
    hiddenUserIds: Set<string>,
    wantedCount: number,
    ...constraints: QueryConstraint[]
  ): Promise<JourneySummary[]> => {
    const journeys = await fetchVisibleEntities<Journey>(
      query(collection(this.ctx.db, 'journeys'), where('isPrivate', '==', false), ...constraints),
      (journey) => !hiddenUserIds.has(journey.userId),
      wantedCount,
    );
    return journeys.map(toJourneySummary);
  };

  private searchUsers = async (
    hiddenUserIds: Set<string>,
    searchKey: string,
  ): Promise<UserSummary[]> => {
    const matchingUsers = await Promise.all(
      ['displayNameLower', 'username'].map((field) =>
        fetchVisibleEntities<StoredUser>(
          query(
            collection(this.ctx.db, 'users'),
            where(field, '>=', searchKey),
            where(field, '<=', lastKeyWithPrefix(searchKey)),
          ),
          (user) => !hiddenUserIds.has(user.id),
          SEARCH_LIMIT,
        ),
      ),
    );
    const uniqueUsers = new Map(matchingUsers.flat().map((user) => [user.id, user]));

    return [...uniqueUsers.values()].slice(0, SEARCH_LIMIT).map(toUserSummary);
  };

  private getCurrentUserInterests = async (): Promise<string[]> => {
    const uid = this.ctx.getCurrentUid();

    if (!uid) {
      return [];
    }

    const user = await getDoc(doc(this.ctx.db, 'users', uid));
    return (user.data()?.interests as string[] | undefined) ?? [];
  };

  /** Own posts, then milestones, then likes and comments, then newest. */
  private rankForHome = (posts: ProgressPost[]): ProgressPost[] => {
    const uid = this.ctx.getCurrentUid();

    const score = (post: ProgressPost): number => {
      const ownScore = uid && post.userId === uid ? OWN_WEIGHT : 0;
      const milestoneScore = post.isMilestone ? MILESTONE_WEIGHT : 0;
      const engagement = (post.likesCount ?? 0) * 2 + (post.commentsCount ?? 0);
      return ownScore + milestoneScore + engagement;
    };

    return [...posts].sort(
      (postA, postB) => score(postB) - score(postA) || compareNewestFirst(postA, postB),
    );
  };

  private toNumberedPage = async (
    posts: ProgressPost[],
    page: number,
    pageSize: number,
  ): Promise<{ posts: ProgressPost[] }> => {
    const start = (page - 1) * pageSize;
    const pagePosts = posts.slice(start, start + pageSize);
    return { posts: await withoutQuotesOfDeletedAccounts(this.ctx, pagePosts) };
  };
}

export default FirestoreFeedController;
