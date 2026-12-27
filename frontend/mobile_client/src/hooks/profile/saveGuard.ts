export interface SaveGuard {
  trackSave: (save: Promise<unknown>) => void
  /** For a change that is saved already: loads that are running may not know it yet. */
  restartRunningLoads: () => void
  loadAfterSaves: <Loaded>(load: () => Promise<Loaded>) => Promise<Loaded>
}

/**
 * Without a connection Firestore holds a bookmark back until there is one, so
 * its save can stay open for hours. Such a write already shows in what it reads.
 */
const MAX_WAIT_FOR_SAVES_MS = 5000

const waitForSaves = async (saves: Promise<unknown>[]): Promise<void> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const longestWait = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, MAX_WAIT_FOR_SAVES_MS)
  })

  await Promise.race([Promise.allSettled(saves), longestWait])
  clearTimeout(timer)
}

/**
 * Keeps a reload from bringing back what the person just changed. A load waits
 * for the saves that are running, and starts over when a new save began while
 * it was reading.
 */
export const createSaveGuard = (): SaveGuard => {
  const runningSaves = new Set<Promise<unknown>>()
  let startedSavesCount = 0

  const trackSave = (save: Promise<unknown>) => {
    const forgetSave = () => runningSaves.delete(save)

    startedSavesCount += 1
    runningSaves.add(save)
    save.then(forgetSave, forgetSave)
  }

  const restartRunningLoads = () => {
    startedSavesCount += 1
  }

  const loadAfterSaves = async <Loaded>(load: () => Promise<Loaded>): Promise<Loaded> => {
    await waitForSaves([...runningSaves])

    const startedSavesCountBeforeLoad = startedSavesCount
    const loaded = await load()

    if (startedSavesCount !== startedSavesCountBeforeLoad) {
      return loadAfterSaves(load)
    }

    return loaded
  }

  return { trackSave, restartRunningLoads, loadAfterSaves }
}
