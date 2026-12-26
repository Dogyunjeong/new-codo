import type { Post } from '../post/PostBasic.type.mts';
import type { JourneyCategory } from './JourneyCategory.type.mts';

export interface JourneyBase {
  id: string;
  userId: string;
  title: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Journey extends JourneyBase {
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

export interface JourneyCreate extends Omit<Journey, 'id' | 'createdAt' | 'updatedAt'> {}

export interface JourneyWithProgress extends Journey {
  totalPosts: number;
  recentPosts: Post[];
}

export interface CreateJourneyRequest {
  title: string;
  description?: string;
  isPrivate?: boolean;
  category?: JourneyCategory;
  emoji?: string;
  color?: string;
}

export interface UpdateJourneyRequest {
  title?: string;
  description?: string;
  isPrivate?: boolean;
  category?: JourneyCategory;
  emoji?: string;
  color?: string;
}
