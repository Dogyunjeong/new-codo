type ChangeListener<Change> = (change: Change) => void

export interface ChangeChannel<Change> {
  publish: (change: Change) => void
  /** Returns the function that stops listening. */
  subscribe: (listener: ChangeListener<Change>) => () => void
}

/** Tells every open screen about a change that was made on one of them. */
export const createChangeChannel = <Change = void>(): ChangeChannel<Change> => {
  const listeners = new Set<ChangeListener<Change>>()

  return {
    publish: (change) => listeners.forEach((notifyListener) => notifyListener(change)),
    subscribe: (listener) => {
      listeners.add(listener)

      return () => {
        listeners.delete(listener)
      }
    },
  }
}
