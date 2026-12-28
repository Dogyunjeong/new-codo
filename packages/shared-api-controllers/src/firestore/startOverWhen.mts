const MAX_TRIES = 5;

/**
 * Queries cannot run inside a transaction, so what they found can be out of date by the time
 * it saves. When its error says so, this starts over with looking things up, a few times.
 */
export const startOverWhen = async <T,>(
  isOutOfDate: (error: unknown) => boolean,
  lookUpAndSave: (isStartedOver: boolean) => Promise<T>,
  triesLeft = MAX_TRIES,
): Promise<T> => {
  try {
    return await lookUpAndSave(triesLeft < MAX_TRIES);
  } catch (error) {
    if (!isOutOfDate(error) || triesLeft === 1) {
      throw error;
    }

    return startOverWhen(isOutOfDate, lookUpAndSave, triesLeft - 1);
  }
};
