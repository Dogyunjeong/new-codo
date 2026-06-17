import { collection, getDocs, query, where, orderBy, limit as fsLimit } from 'firebase/firestore';
import { FirestoreBaseController } from './FirestoreContext.mts';
import { snapshotsToEntities } from './mappers.mts';
import type { ProgressPost } from './types.mts';

interface RankablePost extends ProgressPost {
  likesCount?: number;
  commentsCount?: number;
}

const OWN_WEIGHT = 1_000_000;
const MILESTONE_WEIGHT = 100_000;

/**
 * Firestore-backed feed controller. Composes/ranks the feed client-side
 * (no server), mirroring the backend `feedBuilder` ordering:
 * own posts → milestones → engagement (likes*2 + comments) → recency.
 */
export class FirestoreFeedController extends FirestoreBaseController {
  public getHomeFeed = async (page = 1, limit = 20): Promise<{ posts: ProgressPost[] }> => {
    const window = page * limit;
    const q = query(collection(this.ctx.db, 'posts'), orderBy('createdAt', 'desc'), fsLimit(window));
    const posts = await this.fetchPosts(q);
    const ranked = this.rank(posts);
    return { posts: this.paginate(ranked, page, limit) };
  };

  public getJourneyTimeline = async (
    journeyId: string,
    page = 1,
    limit = 20,
  ): Promise<{ posts: ProgressPost[] }> => {
    const q = query(
      collection(this.ctx.db, 'posts'),
      where('journeyId', '==', journeyId),
      orderBy('createdAt', 'desc'),
    );
    const posts = await this.fetchPosts(q);
    return { posts: this.paginate(posts, page, limit) };
  };

  public getUserFeed = async (
    userId: string,
    page = 1,
    limit = 20,
  ): Promise<{ posts: ProgressPost[] }> => {
    const q = query(
      collection(this.ctx.db, 'posts'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
    );
    const posts = await this.fetchPosts(q);
    return { posts: this.paginate(posts, page, limit) };
  };

  public getHashtagFeed = async (
    hashtag: string,
    page = 1,
    limit = 20,
  ): Promise<{ posts: ProgressPost[] }> => {
    const tag = hashtag.startsWith('#') ? hashtag : `#${hashtag}`;
    const q = query(
      collection(this.ctx.db, 'posts'),
      where('hashtags', 'array-contains', tag),
      orderBy('createdAt', 'desc'),
    );
    const posts = await this.fetchPosts(q);
    return { posts: this.paginate(posts, page, limit) };
  };

  // Serverless: nothing to invalidate, queries are always live.
  public refreshFeed = async (): Promise<{ success: boolean }> => ({ success: true });

  private fetchPosts = async (q: ReturnType<typeof query>): Promise<RankablePost[]> => {
    const snap = await getDocs(q);
    return snapshotsToEntities<RankablePost>(snap);
  };

  private rank = (posts: RankablePost[]): RankablePost[] => {
    const uid = this.ctx.getCurrentUid();

    const score = (post: RankablePost): number => {
      const ownScore = uid && post.userId === uid ? OWN_WEIGHT : 0;
      const milestoneScore = post.isMilestone ? MILESTONE_WEIGHT : 0;
      const engagement = (post.likesCount ?? 0) * 2 + (post.commentsCount ?? 0);
      return ownScore + milestoneScore + engagement;
    };

    return [...posts].sort((a, b) => {
      const diff = score(b) - score(a);

      if (diff !== 0) {
        return diff;
      }

      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  };

  private paginate = <T,>(items: T[], page: number, limit: number): T[] => {
    const start = (page - 1) * limit;
    return items.slice(start, start + limit);
  };
}

export default FirestoreFeedController;
