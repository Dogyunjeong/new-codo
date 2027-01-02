import { normalizeHashtags } from './searchText.mts';
import { toValidContent, toValidLinkUrl } from './stepContent.mts';
import { toHappenedAt } from './stepTime.mts';
import type { CreateStepRequest, ProgressPost } from './types.mts';

/** A post with everything its author wrote and chose, before anything stored is known. */
export type DraftPost = Omit<
  ProgressPost,
  | 'journeyTitle'
  | 'journeyCategory'
  | 'journeyCommunity'
  | 'isPrivate'
  | 'likesCount'
  | 'commentsCount'
> &
  Required<Pick<ProgressPost, 'isStepPrivate' | 'happenedAt'>>;

/** Throws when the step is empty, or when a part of it is not valid. */
export const toDraftPost = (
  request: CreateStepRequest,
  { id, userId }: Pick<ProgressPost, 'id' | 'userId'>,
): DraftPost => {
  const content = toValidContent(request.content);

  if (!content && request.mediaFiles.length === 0) {
    throw new Error('Step is empty');
  }

  const now = new Date();

  return {
    id,
    userId,
    journeyId: request.journeyId,
    content,
    mediaFiles: request.mediaFiles,
    linkUrl: toValidLinkUrl(request.linkUrl),
    hashtags: normalizeHashtags(request.hashtags),
    isMilestone: request.isMilestone,
    moment: request.moment,
    isStepPrivate: request.isPrivate ?? false,
    happenedAt: toHappenedAt(request.happenedAt, now),
    createdAt: now,
    updatedAt: now,
  };
};
