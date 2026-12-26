import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
  type QueryConstraint,
} from 'firebase/firestore';
import { MAX_IN_FILTER_VALUES, splitIntoChunks } from './chunks.mts';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { toJourneySummary } from './journeyMappers.mts';
import { snapshotsToEntities } from './mappers.mts';
import {
  fetchPosts,
  fetchPostsByJourney,
  fetchPostsByUser,
  newestPostsFirst,
  onlyPublicPosts,
} from './postQueries.mts';
import { lastKeyWithPrefix, toHashtag, toSearchKey } from './searchText.mts';
import { buildStepDetails } from './stepDetails.mts';
import { compareNewestFirst, pageConstraints, toPostPage } from './stepPages.mts';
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

const EXPLORE_LIMIT = 10;
const SEARCH_LIMIT = 20;
const OWN_WEIGHT = 1_000_000;
const MILESTONE_WEIGHT = 100_000;

/** Feeds, explore and search. Everything here shows public steps only. */
export class FirestoreFeedController extends FirestoreBaseController {
  // ----- Feeds, one page at a time -----

  /** Newest public steps; within a page, the user's interests come first. */
  public getForYouFeed = async (cursor?: string): Promise<StepPage> => {
    const [posts, interests] = await Promise.all([
      this.fetchPublicPostPage(cursor),
      this.getCurrentUserInterests(),
    ]);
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
    const follows = await getDocs(
      query(collection(this.ctx.db, 'follows'), where('followerId', '==', uid)),
    );
    const followingIds = follows.docs.map((follow) => follow.data().followingId as string);

    // One query takes 30 authors at most, so load a page per group and merge them.
    const postsPerGroup = await Promise.all(
      splitIntoChunks(followingIds, MAX_IN_FILTER_VALUES).map((followingIdChunk) =>
        this.fetchPublicPostPage(cursor, where('userId', 'in', followingIdChunk)),
      ),
    );

    return this.toStepPage(postsPerGroup.flat().sort(compareNewestFirst));
  };

  public getCategoryFeed = async (category: JourneyCategory, cursor?: string): Promise<StepPage> =>
    this.toStepPage(
      await this.fetchPublicPostPage(cursor, where('journeyCategory', '==', category)),
    );

  // ----- Discovering -----

  /** The most liked steps, and the journeys with the latest steps. */
  public getExplore = async (): Promise<{
    popularSteps: StepDetails[];
    journeys: JourneySummary[];
  }> => {
    const [popularPosts, journeys] = await Promise.all([
      fetchPosts(
        this.ctx,
        onlyPublicPosts,
        orderBy('likesCount', 'desc'),
        orderBy('createdAt', 'desc'),
        limit(EXPLORE_LIMIT),
      ),
      this.fetchPublicJourneys(orderBy('lastStepAt', 'desc'), limit(EXPLORE_LIMIT)),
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

    const [users, journeys, posts] = await Promise.all([
      this.searchUsers(searchKey),
      this.fetchPublicJourneys(
        where('titleLower', '>=', searchKey),
        where('titleLower', '<=', lastKeyWithPrefix(searchKey)),
        limit(SEARCH_LIMIT),
      ),
      this.fetchPostsByHashtag(searchKey, limit(SEARCH_LIMIT)),
    ]);

    return { users, journeys, steps: await buildStepDetails(this.ctx, posts) };
  };

  // ----- Page-numbered feeds, used by the old screens -----

  public getHomeFeed = async (page = 1, pageSize = 20): Promise<{ posts: ProgressPost[] }> => {
    const posts = await fetchPosts(
      this.ctx,
      onlyPublicPosts,
      ...newestPostsFirst,
      limit(page * pageSize),
    );
    return { posts: this.paginate(this.rankForHome(posts), page, pageSize) };
  };

  public getJourneyTimeline = async (
    journeyId: string,
    page = 1,
    pageSize = 20,
  ): Promise<{ posts: ProgressPost[] }> => ({
    posts: this.paginate(await fetchPostsByJourney(this.ctx, journeyId), page, pageSize),
  });

  public getUserFeed = async (
    userId: string,
    page = 1,
    pageSize = 20,
  ): Promise<{ posts: ProgressPost[] }> => ({
    posts: this.paginate(await fetchPostsByUser(this.ctx, userId), page, pageSize),
  });

  public getHashtagFeed = async (
    hashtag: string,
    page = 1,
    pageSize = 20,
  ): Promise<{ posts: ProgressPost[] }> => ({
    posts: this.paginate(await this.fetchPostsByHashtag(hashtag), page, pageSize),
  });

  // Serverless: nothing to invalidate, queries are always live.
  public refreshFeed = async (): Promise<{ success: boolean }> => ({ success: true });

  // ----- Shared steps -----

  private fetchPublicPostPage = async (
    cursor: string | undefined,
    ...filters: QueryConstraint[]
  ): Promise<ProgressPost[]> =>
    fetchPosts(
      this.ctx,
      onlyPublicPosts,
      ...filters,
      ...newestPostsFirst,
      ...pageConstraints(cursor),
    );

  private toStepPage = async (posts: ProgressPost[]): Promise<StepPage> => {
    const { posts: pagePosts, nextCursor } = toPostPage(posts);
    return { steps: await buildStepDetails(this.ctx, pagePosts), nextCursor };
  };

  private fetchPostsByHashtag = async (
    hashtag: string,
    ...constraints: QueryConstraint[]
  ): Promise<ProgressPost[]> =>
    fetchPosts(
      this.ctx,
      onlyPublicPosts,
      where('hashtags', 'array-contains', toHashtag(hashtag)),
      ...newestPostsFirst,
      ...constraints,
    );

  private fetchPublicJourneys = async (
    ...constraints: QueryConstraint[]
  ): Promise<JourneySummary[]> => {
    const snapshot = await getDocs(
      query(collection(this.ctx.db, 'journeys'), where('isPrivate', '==', false), ...constraints),
    );
    return snapshotsToEntities<Journey>(snapshot).map(toJourneySummary);
  };

  private searchUsers = async (searchKey: string): Promise<UserSummary[]> => {
    const matchingSnapshots = await Promise.all(
      ['displayNameLower', 'username'].map((field) =>
        getDocs(
          query(
            collection(this.ctx.db, 'users'),
            where(field, '>=', searchKey),
            where(field, '<=', lastKeyWithPrefix(searchKey)),
            limit(SEARCH_LIMIT),
          ),
        ),
      ),
    );
    const matchingUsers = matchingSnapshots.flatMap((snapshot) =>
      snapshotsToEntities<StoredUser>(snapshot),
    );
    const uniqueUsers = new Map(matchingUsers.map((user) => [user.id, user]));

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

  private paginate = <T,>(items: T[], page: number, pageSize: number): T[] => {
    const start = (page - 1) * pageSize;
    return items.slice(start, start + pageSize);
  };
}

export default FirestoreFeedController;
