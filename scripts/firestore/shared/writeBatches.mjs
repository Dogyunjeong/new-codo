/** Below Firestore's limit of 500 writes in one batch. */
export const MAX_WRITES_PER_BATCH = 400;

export const splitIntoChunks = (items, chunkSize) =>
  Array.from({ length: Math.ceil(items.length / chunkSize) }, (_, index) =>
    items.slice(index * chunkSize, (index + 1) * chunkSize),
  );

/** Runs `addWrite(batch, item)`, which adds one write, for every item. */
export const writeInBatches = async (firestore, items, addWrite) => {
  const batches = splitIntoChunks(items, MAX_WRITES_PER_BATCH).map((chunk) => {
    const batch = firestore.batch();
    chunk.forEach((item) => addWrite(batch, item));
    return batch;
  });

  await Promise.all(batches.map((batch) => batch.commit()));
};
