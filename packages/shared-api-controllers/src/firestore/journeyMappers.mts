import {
  ACTIVE_JOURNEY_MAX_DAYS_SINCE_LAST_STEP,
  DEFAULT_JOURNEY_CATEGORY,
  type Journey,
  type JourneySummary,
} from './types.mts';

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

const getJourneyActivity = (lastStepAt: Date | null | undefined): JourneySummary['activity'] => {
  if (!lastStepAt) {
    return 'ongoing';
  }

  const daysSinceLastStep = (Date.now() - lastStepAt.getTime()) / MILLISECONDS_PER_DAY;

  if (daysSinceLastStep < ACTIVE_JOURNEY_MAX_DAYS_SINCE_LAST_STEP) {
    return 'active';
  }

  return 'ongoing';
};

export const toJourneySummary = (journey: Journey): JourneySummary => ({
  id: journey.id,
  userId: journey.userId,
  title: journey.title,
  description: journey.description ?? '',
  category: journey.category ?? DEFAULT_JOURNEY_CATEGORY,
  emoji: journey.emoji,
  color: journey.color,
  coverImageUrl: journey.coverImageUrl,
  stepsCount: journey.stepsCount ?? 0,
  isPrivate: journey.isPrivate,
  activity: getJourneyActivity(journey.lastStepAt),
  createdAt: journey.createdAt,
});
