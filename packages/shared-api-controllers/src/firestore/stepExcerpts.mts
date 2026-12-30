import { getPhotoUrls } from './postPhotos.mts';
import { toInspirationExcerpt } from '../inspirationExcerpt.mts';
import { getHappenedAt } from './stepTime.mts';
import type { AuthorDetails, ProgressPost, StepExcerpt, StepMark } from './types.mts';

/** A step as one point on a line. */
export const toStepMark = (post: ProgressPost): StepMark => ({
  stepId: post.id,
  happenedAt: getHappenedAt(post),
  moment: post.moment ?? null,
  isMilestone: post.isMilestone ?? false,
  isPrivate: post.isStepPrivate ?? false,
});

/** A step short enough to stand beside another one. */
export const toStepExcerpt = (post: ProgressPost, author: AuthorDetails): StepExcerpt => ({
  ...toStepMark(post),
  author,
  excerpt: toInspirationExcerpt(post.content),
  hasPhotos: getPhotoUrls(post).length > 0,
});
