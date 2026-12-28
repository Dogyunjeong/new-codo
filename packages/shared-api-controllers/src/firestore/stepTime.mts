import type { ProgressPost } from './types.mts';

const MIDDAY_HOUR = 12;

/** When the step happened. Old posts do not say so until the backfill has run. */
export const getHappenedAt = (post: ProgressPost): Date => post.happenedAt ?? post.createdAt;

/**
 * When a step happened, from any time on the day the user picked. Midday keeps most
 * readers in other time zones on the same day. Throws when the day is still to come.
 */
export const toHappenedAt = (pickedTime: Date | undefined, now: Date): Date => {
  if (!pickedTime) {
    return now;
  }

  const midday = new Date(pickedTime);
  midday.setHours(MIDDAY_HOUR, 0, 0, 0);

  if (Number.isNaN(midday.getTime())) {
    throw new Error('The date of the step is not valid');
  }

  if (midday.toDateString() === now.toDateString()) {
    return now;
  }

  if (midday > now) {
    throw new Error('A step cannot happen in the future');
  }

  return midday;
};

/**
 * The order of a journey, first step first. Two steps with the same picked day stand
 * in the order in which they were shared. Same order as the queries in stepNeighbors.mts.
 */
export const compareFirstStepFirst = (postA: ProgressPost, postB: ProgressPost): number =>
  getHappenedAt(postA).getTime() - getHappenedAt(postB).getTime() ||
  postA.createdAt.getTime() - postB.createdAt.getTime();

export const compareLatestStepFirst = (postA: ProgressPost, postB: ProgressPost): number =>
  compareFirstStepFirst(postB, postA);
