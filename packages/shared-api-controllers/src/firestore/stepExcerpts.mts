import { toInspirationExcerpt } from '../inspirationExcerpt.mts';
import { getPhotoUrls } from './postPhotos.mts';
import { getHappenedAt } from './stepTime.mts';
import type { AuthorDetails, ProgressPost, StepExcerpt } from './types.mts';

/** A step short enough to stand beside another one. */
export const toStepExcerpt = (post: ProgressPost, author: AuthorDetails): StepExcerpt => ({
  stepId: post.id,
  author,
  excerpt: toInspirationExcerpt(post.content),
  hasPhotos: getPhotoUrls(post).length > 0,
  isPrivate: post.isStepPrivate ?? false,
  happenedAt: getHappenedAt(post),
});
