export interface WriteQueue {
  /** Starts `write` once everything added earlier has ended, and settles as it does. */
  add: <Result>(write: () => Promise<Result>) => Promise<Result>
  /** Resolves once everything added so far has ended, also when some of it failed. */
  waitUntilEmpty: () => Promise<void>
}

export const createWriteQueue = (): WriteQueue => {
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

const queuesByDocumentPath = new Map<string, WriteQueue>()

/**
 * The same queue for everyone who writes this document. A write can outlive its
 * screen, and its undo must not replace what was saved after it.
 */
export const getWriteQueue = (documentPath: string): WriteQueue => {
  const existingQueue = queuesByDocumentPath.get(documentPath)

  if (existingQueue) {
    return existingQueue
  }

  const newQueue = createWriteQueue()
  queuesByDocumentPath.set(documentPath, newQueue)
  return newQueue
}
