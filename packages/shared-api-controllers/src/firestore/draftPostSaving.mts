import { doc, type Transaction } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { toInspirationFields } from './inspiringPosts.mts';
import type { DraftPost } from './postDrafts.mts';
import type { RelatedPosts } from './postSavingLookups.mts';
import { isPostPrivate } from './privacyChecks.mts';
import { isSameVersion, StepChangedError } from './stepChangedError.mts';
import { StepInspirationError } from './stepInspirationError.mts';
import {
  readJourney,
  readPostWithTotals,
  saveAuthorTotals,
  saveJourneyTotals,
} from './stepTotals.mts';
import type { Journey, ProgressPost, StoredUser } from './types.mts';

export interface SavedPost {
  post: ProgressPost;
  journey: Journey;
  author: StoredUser;
}

/**
 * Save a draft together with the totals that count it. Throws a StepChangedError when the
 * related posts are out of date, and a StepInspirationError when a public post would quote a
 * private one.
 */
export const saveDraftPost = async (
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
    journeyCommunity: journey.community ?? null,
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
