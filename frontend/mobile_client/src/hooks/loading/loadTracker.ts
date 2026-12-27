/** Whether no newer load has started, and nothing has outdated the loads, since it was made. */
type IsLatestLoad = () => boolean

export interface LoadTracker {
  /** Call when a load starts. Every load before it is outdated from then on. */
  startLoad: () => IsLatestLoad
  /** For a request that continues the latest load, such as its next page. */
  continueLatestLoad: () => IsLatestLoad
  /** Outdates the loads that are still running, so that their answers are dropped. */
  outdateLoads: () => void
}

/** Answers can arrive in another order than they were asked for. This tells which one still counts. */
export const createLoadTracker = (): LoadTracker => {
  let latestLoadNumber = 0

  const continueLatestLoad = () => {
    const loadNumber = latestLoadNumber

    return () => loadNumber === latestLoadNumber
  }

  const outdateLoads = () => {
    latestLoadNumber += 1
  }

  const startLoad = () => {
    outdateLoads()
    return continueLatestLoad()
  }

  return { startLoad, continueLatestLoad, outdateLoads }
}
