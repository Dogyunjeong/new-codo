import { steps } from './data/steps.mjs';

const HOUR_IN_MS = 60 * 60 * 1000;
const DAY_IN_MS = 24 * HOUR_IN_MS;
const MIDDAY_HOUR = 12;

export const createDateReader = (now) => {
  const daysBeforeNow = (days) => new Date(now.getTime() - days * DAY_IN_MS);

  // Without a stated hour, steps are spread over the day instead of all at once.
  const stepDate = (step) => {
    const hoursAgo = step.hoursAgo ?? (steps.indexOf(step) * 5) % 11;
    return new Date(daysBeforeNow(step.daysAgo).getTime() - hoursAgo * HOUR_IN_MS);
  };

  // A step on a picked day happened at midday, as in the app's stepTime.mts.
  const stepHappenedDate = (step) => {
    if (step.happenedDaysAgo === undefined) {
      return stepDate(step);
    }

    const midday = daysBeforeNow(step.happenedDaysAgo);
    midday.setHours(MIDDAY_HOUR, 0, 0, 0);
    return midday;
  };

  return { daysBeforeNow, stepDate, stepHappenedDate };
};
