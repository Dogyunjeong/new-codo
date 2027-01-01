import type { Journey, ProgressPost } from './types.mts';

/** The rules let nobody else read an old journey that does not say who can see it. */
export const isJourneyPrivate = ({ isPrivate }: Pick<Journey, 'isPrivate'>): boolean =>
  isPrivate !== false;

/** Whether nobody but its author can read a post. The rules check the same. */
export const isPostPrivate = (
  journey: Pick<Journey, 'isPrivate'>,
  post: Pick<ProgressPost, 'isStepPrivate'>,
): boolean => isJourneyPrivate(journey) || post.isStepPrivate === true;
