import { loadOtherCountedPosts, type OtherCountedPosts } from './countedPosts.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { loadInspiringPost, type InspiringPost } from './inspiringPosts.mts';
import type { DraftPost } from './postDrafts.mts';
import { getPostFromServer } from './postLookups.mts';
import type { ProgressPost } from './types.mts';

/** What saving a post depends on, besides its journey and its author. */
export interface RelatedPosts {
  inspiringPost: InspiringPost | null;
  /** The post as an earlier try saved it, although the app never heard back. */
  earlierPost: ProgressPost | null;
  /** Null for a new step that looks like the latest of all, or that is not counted. */
  otherPosts: OtherCountedPosts | null;
  /** Of the journey that the earlier try named, if that was another one. */
  otherPostsOfEarlierJourney: OtherCountedPosts | null;
}

/** Queries cannot run inside a transaction, so call this before starting one. */
export const loadRelatedPosts = async (
  ctx: FirestoreContext,
  draft: DraftPost,
  { inspiringPostId, isStartedOver }: { inspiringPostId?: string; isStartedOver: boolean },
): Promise<RelatedPosts> => {
  const [inspiringPost, earlierPost] = await Promise.all([
    loadInspiringPost(ctx, inspiringPostId),
    getPostFromServer(ctx, draft.id),
  ]);
  // Most steps are new ones of today. They need no look at the others, unless one of those
  // turned out to be later: from another device, whose clock may be ahead.
  const isOrdinaryNewStep =
    !isStartedOver && !earlierPost && (draft.isStepPrivate || draft.happenedAt >= draft.createdAt);
  const isMoved = earlierPost !== null && earlierPost.journeyId !== draft.journeyId;
  const [otherPosts, otherPostsOfEarlierJourney] = await Promise.all([
    isOrdinaryNewStep ? null : loadOtherCountedPosts(ctx, draft),
    isMoved ? loadOtherCountedPosts(ctx, earlierPost) : null,
  ]);

  return { inspiringPost, earlierPost, otherPosts, otherPostsOfEarlierJourney };
};
