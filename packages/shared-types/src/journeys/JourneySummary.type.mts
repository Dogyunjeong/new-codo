import type { CommunityId } from '../communities/Community.type.mts';
import type { JourneyCategory } from './JourneyCategory.type.mts';

/** A journey is 'active' while its last step is under this many days old. */
export const ACTIVE_JOURNEY_MAX_DAYS_SINCE_LAST_STEP = 14;

export type JourneyActivity = 'active' | 'ongoing';

/** A journey as the app shows it on cards and lists. */
export interface JourneySummary {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: JourneyCategory;
  /** Null or missing: in none. */
  community?: CommunityId | null;
  emoji?: string;
  color?: string;
  coverImageUrl?: string;
  /** This and `lastStepAt` hold the private steps too, but only for the owner. */
  stepsCount: number;
  /** Null while there is no step. */
  lastStepAt: Date | null;
  isPrivate: boolean;
  activity: JourneyActivity;
  createdAt: Date;
}
