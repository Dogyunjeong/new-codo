import { getHappenedAt } from './stepTime.mts';
import {
  ACTIVE_JOURNEY_MAX_DAYS_SINCE_LAST_STEP,
  DEFAULT_JOURNEY_CATEGORY,
  type Journey,
  type JourneySummary,
  type ProgressPost,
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

/** The rules let nobody else read an old journey that does not say who can see it. */
export const isJourneyPrivate = ({ isPrivate }: Pick<Journey, 'isPrivate'>): boolean =>
  isPrivate !== false;

/** When the latest of the posts happened, unless a time that is already known is later. */
export const getLastStepAt = (posts: ProgressPost[], knownTime?: Date | null): Date | null =>
  posts.map(getHappenedAt).reduce<Date | null>((lastStepAt, happenedAt) => {
    if (lastStepAt && lastStepAt >= happenedAt) {
      return lastStepAt;
    }

    return happenedAt;
  }, knownTime ?? null);

/**
 * A journey as its owner sees it. What is stored is public with the journey, so it leaves
 * out the private steps. The posts may belong to any journey of the owner.
 */
export const withOwnPrivatePosts = (journey: Journey, ownPrivatePosts: ProgressPost[]): Journey => {
  const privatePosts = ownPrivatePosts.filter((post) => post.journeyId === journey.id);

  return {
    ...journey,
    stepsCount: (journey.stepsCount ?? 0) + privatePosts.length,
    lastStepAt: getLastStepAt(privatePosts, journey.lastStepAt),
  };
};

/** A journey as everyone else sees it. For the owner, use `toOwnJourneySummary`. */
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
  lastStepAt: journey.lastStepAt ?? null,
  isPrivate: isJourneyPrivate(journey),
  activity: getJourneyActivity(journey.lastStepAt),
  createdAt: journey.createdAt,
});

export const toOwnJourneySummary = (
  journey: Journey,
  ownPrivatePosts: ProgressPost[],
): JourneySummary => toJourneySummary(withOwnPrivatePosts(journey, ownPrivatePosts));
