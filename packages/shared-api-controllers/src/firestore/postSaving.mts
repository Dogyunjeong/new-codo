import { doc, runTransaction, type Transaction } from 'firebase/firestore';
import { loadOtherCountedPosts, type OtherCountedPosts } from './countedPosts.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { loadInspiringPost, toInspirationFields, type InspiringPost } from './inspiringPosts.mts';
import { withOwnPrivatePosts } from './journeyMappers.mts';
import { fetchOwnPrivatePosts } from './ownPrivatePosts.mts';
import { toDraftPost, type DraftPost } from './postDrafts.mts';
import { createPostId, getPostFromServer } from './postLookups.mts';
import { getPhotosNotInPost } from './postPhotos.mts';
import { isPostPrivate } from './postPrivacy.mts';
import { removeQuotesOf } from './quoteRemoval.mts';
import { isSameVersion, startOverWhenStepChanged, StepChangedError } from './stepChangedError.mts';
import { StepInspirationError } from './stepInspirationError.mts';
import {
  readJourney,
  readPostWithTotals,
  saveAuthorTotals,
  saveJourneyTotals,
} from './stepTotals.mts';
import { deleteStoredPhotos } from './storedPhotos.mts';
import type { CreateStepRequest, Journey, ProgressPost, StoredUser } from './types.mts';

interface SavedPost {
  post: ProgressPost;
  journey: Journey;
  author: StoredUser;
}

interface RelatedPosts {
  inspiringPost: InspiringPost | null;
  /** The post as an earlier try saved it, although the app never heard back. */
  earlierPost: ProgressPost | null;
  /** Null for a new step that looks like the latest of all, or that is not counted. */
  otherPosts: OtherCountedPosts | null;
  /** Of the journey that the earlier try named, if that was another one. */
  otherPostsOfEarlierJourney: OtherCountedPosts | null;
}

/** Queries cannot run inside a transaction, so call this before starting one. */
const loadRelatedPosts = async (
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

const saveDraft = async (
  ctx: FirestoreContext,
  transaction: Transaction,
  draft: DraftPost,
  { inspiringPost, earlierPost, otherPosts, otherPostsOfEarlierJourney }: RelatedPosts,
): Promise<SavedPost> => {
  const earlierJourneyId = otherPostsOfEarlierJourney?.journey?.id;
  const [{ post: savedPost, journey, author }, earlierJourney] = await Promise.all([
    readPostWithTotals(ctx, transaction, draft),
    earlierJourneyId ? readJourney(ctx, transaction, earlierJourneyId) : null,
  ]);

  if (!journey) {
    throw new Error('Journey not found');
  }

  if (!author) {
    throw new Error('Profile not found');
  }

  const isPrivate = isPostPrivate(journey, draft);

  if (inspiringPost && inspiringPost.post.isPrivate !== false && !isPrivate) {
    throw new StepInspirationError('private');
  }

  const post: ProgressPost = {
    ...draft,
    ...toInspirationFields(inspiringPost),
    journeyTitle: journey.title,
    journeyCategory: journey.category,
    isPrivate,
    likesCount: savedPost?.likesCount ?? 0,
    commentsCount: savedPost?.commentsCount ?? 0,
  };

  // This transaction runs again when its own answer got lost. Then everything is saved.
  if (isSameVersion(savedPost, post)) {
    return { post, journey, author };
  }

  if (!isSameVersion(savedPost, earlierPost)) {
    throw new StepChangedError();
  }

  const change = { before: savedPost, after: post };
  transaction.set(doc(ctx.db, 'posts', post.id), post);
  saveAuthorTotals(ctx, transaction, author, change);

  if (earlierJourney) {
    saveJourneyTotals(ctx, transaction, earlierJourney, change, otherPostsOfEarlierJourney);
  }

  return {
    post,
    journey: saveJourneyTotals(ctx, transaction, journey, change, otherPosts),
    author,
  };
};

/** Take back what other people could see of an earlier try, and this one no longer shows. */
const removeRestOfEarlierPost = async (
  ctx: FirestoreContext,
  earlierPost: ProgressPost,
  post: ProgressPost,
): Promise<void> => {
  // Not awaited: the step is saved, and the photos it no longer shows can go later.
  void deleteStoredPhotos(ctx, getPhotosNotInPost(earlierPost.mediaFiles ?? [], post));

  // Awaited, unlike the photos: if it fails, trying once more takes these words back.
  if (post.isPrivate) {
    await removeQuotesOf(ctx, [post.id]);
  }
};

/** The journey as its owner sees it, now that the post is in it. */
const toJourneyOfOwner = (
  journey: Journey,
  post: ProgressPost,
  ownPrivatePosts: ProgressPost[],
): Journey => {
  const otherPrivatePosts = ownPrivatePosts.filter(({ id }) => id !== post.id);

  return withOwnPrivatePosts(
    journey,
    post.isStepPrivate ? [post, ...otherPrivatePosts] : otherPrivatePosts,
  );
};

/**
 * Add a post to a journey. When an earlier try already saved it, this updates that post to
 * the request, and moves it when the request names another journey. Returns the journey as
 * its owner sees it, and the author of the quoted post.
 */
export const savePost = async (
  ctx: FirestoreContext,
  request: CreateStepRequest,
): Promise<SavedPost & { quotedAuthor: StoredUser | undefined }> => {
  // One id, also when it has to start over, so that it never saves the step twice.
  const ids = { id: request.stepId ?? createPostId(ctx), userId: requireUid(ctx) };

  return startOverWhenStepChanged(async (isStartedOver) => {
    const draft = toDraftPost(request, ids);
    const [relatedPosts, ownPrivatePosts] = await Promise.all([
      loadRelatedPosts(ctx, draft, { inspiringPostId: request.inspiredFromStepId, isStartedOver }),
      fetchOwnPrivatePosts(ctx),
    ]);
    const { post, journey, author } = await runTransaction(ctx.db, (transaction) =>
      saveDraft(ctx, transaction, draft, relatedPosts),
    );

    if (relatedPosts.earlierPost) {
      await removeRestOfEarlierPost(ctx, relatedPosts.earlierPost, post);
    }

    return {
      post,
      journey: toJourneyOfOwner(journey, post, ownPrivatePosts),
      author,
      quotedAuthor: relatedPosts.inspiringPost?.author,
    };
  });
};
