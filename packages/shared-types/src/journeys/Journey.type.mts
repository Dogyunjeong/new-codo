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
  emoji?: string;
  color?: string;
  coverImageUrl?: string;
  /** Null until the first step is added. */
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
  emoji?: string;
  color?: string;
}

export type UpdateJourneyRequest = Partial<CreateJourneyRequest>;
