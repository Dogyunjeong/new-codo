export interface JourneyWriteQueue {
  /** Starts `write` once everything added earlier has ended, and settles as it does. */
  add: <Result>(write: () => Promise<Result>) => Promise<Result>
  /** Resolves once everything added so far has ended, also when some of it failed. */
  waitUntilEmpty: () => Promise<void>
}

export const createJourneyWriteQueue = (): JourneyWriteQueue => {
  let previousWrites: Promise<void> = Promise.resolve()

  const add = <Result>(write: () => Promise<Result>): Promise<Result> => {
    const addedWrite = previousWrites.then(write)
    // A failed write must not block the next one.
    previousWrites = addedWrite.then(
      () => undefined,
      () => undefined
    )

    return addedWrite
  }

  return { add, waitUntilEmpty: () => previousWrites }
}

const queuesByJourneyId = new Map<string, JourneyWriteQueue>()

/**
 * The same queue for every form that edits this journey. Writes can outlive their
 * form, and the undo of a closed form must not replace what a newer form saved.
 */
export const getJourneyWriteQueue = (journeyId: string): JourneyWriteQueue => {
  const existingQueue = queuesByJourneyId.get(journeyId)

  if (existingQueue) {
    return existingQueue
  }

  const newQueue = createJourneyWriteQueue()
  queuesByJourneyId.set(journeyId, newQueue)
  return newQueue
}
