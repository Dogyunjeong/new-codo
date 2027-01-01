import type { StepChange } from './stepChanges'

export interface StepChangeRecord {
  addChange: (change: StepChange) => void
  /**
   * Call it when a load starts. The function it returns gives the changes made since then, which
   * the answer can be too old to contain.
   */
  trackChanges: () => () => StepChange[]
}

export const createStepChangeRecord = (): StepChangeRecord => {
  const changes: StepChange[] = []

  return {
    addChange: (change) => {
      changes.push(change)
    },
    trackChanges: () => {
      const earlierChangesCount = changes.length

      return () => changes.slice(earlierChangesCount)
    },
  }
}
