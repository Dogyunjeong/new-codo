import type { CommunityId } from '../communities/Community.type.mts';
import type { JourneyCategory } from '../journeys/JourneyCategory.type.mts';
import type { StepInspiration, StepMoment } from '../steps/StepDetails.type.mts';
import type { Post } from './PostBasic.type.mts';

export interface ProgressPost extends Post {
  journeyId: string;
  isMilestone: boolean;
  /**
   * Who can read it, as firestore.rules and every query see it: true when the journey
   * is private or `isStepPrivate` is.
   */
  isPrivate: boolean;
  /** The author's own choice for this one step. Missing on old posts, which means false. */
  isStepPrivate?: boolean;
  /**
   * The try to open this step to others that did it, or the last one since. Undoing a try
   * leaves the step alone when it names another one. Missing while the step is private, and
   * on a step that was public from the start.
   */
  sharingId?: string;
  /** Missing on old posts until the backfill has run. */
  happenedAt?: Date;
  // Copied from the journey, so a post can be filtered and shown on its own
  journeyTitle: string;
  journeyCategory: JourneyCategory;
  /** Null or missing: the journey is in no community. */
  journeyCommunity?: CommunityId | null;
  moment: StepMoment;
  linkUrl?: string;
  inspiredFromPostId?: string;
  inspiredBy?: StepInspiration;
  likesCount: number;
  commentsCount: number;
}
