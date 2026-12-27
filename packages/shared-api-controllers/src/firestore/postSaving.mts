import { doc, increment, runTransaction } from 'firebase/firestore';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { getInspiringPost, toStepInspiration } from './inspiringPosts.mts';
import {
  getRemainingJourneyPosts,
  toJourneyWithoutPost,
  type RemainingJourneyPosts,
} from './journeyWithoutPost.mts';
import { STEP_CHANGED_MESSAGE, toJourneyWithPost } from './journeyWithPost.mts';
import { snapshotToEntity } from './mappers.mts';
import { createPostId, getPostFromServer } from './postLookups.mts';
import { getPhotosNotInPost } from './postPhotos.mts';
import { normalizeHashtags } from './searchText.mts';
import { toValidContent, toValidLinkUrl } from './stepContent.mts';
import { StepInspirationError } from './stepInspirationError.mts';
import { deleteStoredPhotos } from './storedPhotos.mts';
import type { CreateStepRequest, Journey, ProgressPost, StepInspiration } from './types.mts';

interface SavedPost {
  post: ProgressPost;
  journey: Journey;
}

interface RelatedPosts {
  inspiringPost: ProgressPost | null;
  inspiredBy: StepInspiration | undefined;
  /** The post as an earlier try saved it, although the app never heard back. */
  earlierPost: ProgressPost | null;
  /** What the journey of the earlier post shows without it. */
  remainingPosts: RemainingJourneyPosts | null;
}

/** The part of a post that the user wrote. Throws when it is empty or not valid. */
const toWrittenPart = (request: CreateStepRequest) => {
  const content = toValidContent(request.content);

  if (!content && request.mediaFiles.length === 0) {
    throw new Error('Step is empty');
  }

  return {
    content,
    mediaFiles: request.mediaFiles,
    linkUrl: toValidLinkUrl(request.linkUrl),
    hashtags: normalizeHashtags(request.hashtags),
    isMilestone: request.isMilestone,
    moment: request.moment,
  };
};

const getEarlierPost = async (
  ctx: FirestoreContext,
  postId: string | undefined,
): Promise<ProgressPost | null> => {
  if (!postId) {
    return null;
  }

  return getPostFromServer(ctx, postId);
};

/** Queries cannot run inside a transaction, so call this before starting one. */
const loadRelatedPosts = async (
  ctx: FirestoreContext,
  request: CreateStepRequest,
): Promise<RelatedPosts> => {
  const [inspiringPost, earlierPost] = await Promise.all([
    getInspiringPost(ctx, request.inspiredFromStepId),
    getEarlierPost(ctx, request.stepId),
  ]);
  const [inspiredBy, remainingPosts] = await Promise.all([
    toStepInspiration(ctx, inspiringPost),
    earlierPost && getRemainingJourneyPosts(ctx, earlierPost),
  ]);

  return { inspiringPost, inspiredBy, earlierPost, remainingPosts };
};

/**
 * Add a post to a journey. When an earlier try already saved it, this updates
 * that post to the request, and moves it when the request names another journey.
 */
export const savePost = async (
  ctx: FirestoreContext,
  request: CreateStepRequest,
): Promise<SavedPost> => {
  const uid = requireUid(ctx);
  const writtenPart = toWrittenPart(request);
  const { inspiringPost, inspiredBy, earlierPost, remainingPosts } = await loadRelatedPosts(
    ctx,
    request,
  );
  const isMoved = Boolean(earlierPost && earlierPost.journeyId !== request.journeyId);
  const postRef = doc(ctx.db, 'posts', request.stepId ?? createPostId(ctx));
  const journeyRef = doc(ctx.db, 'journeys', request.journeyId);
  const earlierJourneyRef = doc(ctx.db, 'journeys', earlierPost?.journeyId || 'none');

  const { replacedPost, ...saved } = await runTransaction(ctx.db, async (transaction) => {
    const [journeySnapshot, postSnapshot, earlierJourneySnapshot] = await Promise.all([
      transaction.get(journeyRef),
      transaction.get(postRef),
      isMoved ? transaction.get(earlierJourneyRef) : null,
    ]);
    const journey = snapshotToEntity<Journey>(journeySnapshot);
    // Also set when this transaction runs again because its own answer got lost.
    const savedPost = snapshotToEntity<ProgressPost>(postSnapshot);

    if (!journey) {
      throw new Error('Journey not found');
    }

    if (inspiringPost?.isPrivate && !journey.isPrivate) {
      throw new StepInspirationError('private');
    }

    const isAlreadyInJourney = savedPost?.journeyId === journey.id;

    // An earlier try arrived only after the step was looked up above.
    if (savedPost && !isAlreadyInJourney && savedPost.journeyId !== earlierPost?.journeyId) {
      throw new Error(STEP_CHANGED_MESSAGE);
    }

    const now = new Date();
    const post: ProgressPost = {
      ...writtenPart,
      id: postRef.id,
      userId: uid,
      journeyId: journey.id,
      journeyTitle: journey.title,
      journeyCategory: journey.category,
      isPrivate: journey.isPrivate,
      inspiredFromPostId: inspiringPost?.id,
      inspiredBy,
      likesCount: savedPost?.likesCount ?? 0,
      commentsCount: savedPost?.commentsCount ?? 0,
      createdAt: now,
      updatedAt: now,
    };
    const journeyWithPost = toJourneyWithPost(journey, { post, savedPost, remainingPosts });

    transaction.set(postRef, post);
    transaction.update(journeyRef, journeyWithPost);

    if (!savedPost) {
      transaction.update(doc(ctx.db, 'users', uid), { stepsCount: increment(1) });
    }

    if (savedPost && !isAlreadyInJourney && remainingPosts && earlierJourneySnapshot?.exists()) {
      transaction.update(
        earlierJourneyRef,
        toJourneyWithoutPost(earlierJourneySnapshot, savedPost, remainingPosts),
      );
    }

    const stepsCount = (journey.stepsCount ?? 0) + (isAlreadyInJourney ? 0 : 1);
    return { post, journey: { ...journey, stepsCount }, replacedPost: savedPost };
  });

  // When the transaction ran twice, replacedPost already has the new photos.
  const earlierPhotos = earlierPost?.mediaFiles ?? replacedPost?.mediaFiles ?? [];
  // Not awaited: the step is saved, and the photos it no longer shows can go later.
  void deleteStoredPhotos(ctx, getPhotosNotInPost(earlierPhotos, saved.post));
  return saved;
};
