import { runTransaction } from 'firebase/firestore';
import { saveDraftPost, type SavedPost } from './draftPostSaving.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { withOwnPrivatePosts } from './journeyMappers.mts';
import { fetchOwnPrivatePosts } from './ownPrivatePosts.mts';
import { toDraftPost } from './postDrafts.mts';
import { createPostId } from './postLookups.mts';
import { getPhotosNotInPost } from './postPhotos.mts';
import { loadRelatedPosts } from './postSavingLookups.mts';
import { removeQuotesOf } from './quoteRemoval.mts';
import { startOverWhenStepChanged } from './stepChangedError.mts';
import { deleteStoredPhotos } from './storedPhotos.mts';
import type { CreateStepRequest, Journey, ProgressPost, StoredUser } from './types.mts';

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
      saveDraftPost(ctx, transaction, draft, relatedPosts),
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
