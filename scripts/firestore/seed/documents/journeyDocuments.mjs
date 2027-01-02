import { toLowerForSearch } from '../../shared/text.mjs';
import { people } from '../data/people.mjs';
import { steps } from '../data/steps.mjs';
import { findByKey } from '../findByKey.mjs';
import { toSeedId } from '../seedIds.mjs';

export const buildJourney = (journey, dates) => {
  const userId = toSeedId(findByKey(people, journey.owner).key);
  const createdAt = dates.daysBeforeNow(journey.startedDaysAgo);
  // Everyone can read this date, so a private step must not show in it.
  const newestStepTime = Math.max(
    createdAt.getTime(),
    ...steps
      .filter((step) => step.journey === journey.key && !step.isPrivate)
      .map((step) => dates.stepDate(step).getTime()),
  );

  return {
    path: `journeys/${toSeedId(journey.key)}`,
    data: {
      id: toSeedId(journey.key),
      userId,
      title: journey.title,
      titleLower: toLowerForSearch(journey.title),
      description: journey.description,
      category: journey.category,
      community: journey.community ?? null,
      emoji: journey.emoji,
      color: journey.color,
      isPrivate: journey.isPrivate ?? false,
      createdAt,
      updatedAt: new Date(newestStepTime),
    },
  };
};
