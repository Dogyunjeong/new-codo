/** Most values Firestore takes in one `in` filter. */
export const MAX_IN_FILTER_VALUES = 30;

/** Writes per batch, safely below the size Firestore accepts. */
export const MAX_BATCH_WRITES = 400;

export const splitIntoChunks = <T,>(items: T[], chunkSize: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / chunkSize) }, (_, index) =>
    items.slice(index * chunkSize, (index + 1) * chunkSize),
  );

/** Run an async step for each item, starting one only after the last has finished. */
export const runInSequence = async <T,>(
  items: T[],
  runStep: (item: T) => Promise<void>,
): Promise<void> =>
  items.reduce((previousSteps, item) => previousSteps.then(() => runStep(item)), Promise.resolve());

/** Items worked on at the same time when each of them needs requests of its own. */
const MAX_ITEMS_AT_ONCE = 10;

/** Run an async step for each item, a few at a time, so a long list does not send all at once. */
export const runFewAtOnce = async <T,>(
  items: T[],
  runStep: (item: T) => Promise<void>,
): Promise<void> =>
  runInSequence(splitIntoChunks(items, MAX_ITEMS_AT_ONCE), async (itemChunk) => {
    await Promise.all(itemChunk.map(runStep));
  });
