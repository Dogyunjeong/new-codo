import type { AuthorDetails } from '../users/UserSummary.type.mts';

/** A step short enough to stand beside another one. */
export interface StepExcerpt {
  stepId: string;
  author: AuthorDetails;
  /** Empty when the step holds only photos. */
  excerpt: string;
  hasPhotos: boolean;
  isPrivate: boolean;
  happenedAt: Date;
}
