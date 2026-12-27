import { useState } from 'react'
import { createLoadTracker, LoadTracker } from './loadTracker'

/** One tracker for as long as the component is mounted. The result is stable. */
export const useLoadTracker = (): LoadTracker => {
  const [loadTracker] = useState(createLoadTracker)

  return loadTracker
}
