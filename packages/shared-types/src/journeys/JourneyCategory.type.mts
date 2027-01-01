export const JOURNEY_CATEGORIES = [
  'career',
  'healing',
  'parenting',
  'mindfulness',
  'health',
  'learning',
  'creativity',
  'other',
] as const;

export type JourneyCategory = (typeof JOURNEY_CATEGORIES)[number];

export const DEFAULT_JOURNEY_CATEGORY: JourneyCategory = 'other';
