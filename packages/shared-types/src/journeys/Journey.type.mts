import type { CommunityId } from '../communities/Community.type.mts';
import type { JourneyCategory } from './JourneyCategory.type.mts';

export interface Journey {
  id: string;
  userId: string;
  title: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
  isPrivate: boolean;
  category: JourneyCategory;
  /** Null or missing: in none. */
  community?: CommunityId | null;
  emoji?: string;
  color?: string;
  // The three below are public with the journey, so they leave out private steps.
  coverImageUrl?: string;
  /** When its latest step happened. Null while there is none. */
  lastStepAt?: Date | null;
  /** Lowercase title, kept only so journeys can be found by prefix search. */
  titleLower: string;
  stepsCount: number;
}

export interface CreateJourneyRequest {
  title: string;
  description?: string;
  isPrivate?: boolean;
  category?: JourneyCategory;
  /** Null takes an existing journey out of its community. */
  community?: CommunityId | null;
  emoji?: string;
  color?: string;
}

export type UpdateJourneyRequest = Partial<CreateJourneyRequest>;
