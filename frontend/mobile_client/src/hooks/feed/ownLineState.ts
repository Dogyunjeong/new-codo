import type { OwnLine } from './loadOwnLine'
import type { StepChange } from './stepChanges'
import { applyStoryChange } from './storyChanges'

export type OwnLineState = OwnLine | { type: 'loading' } | { type: 'failed' }

/** True when the change took away the step that Home shows, so another one is the last now. */
export const isOwnLastStepDeleted = (ownLine: OwnLineState, change: StepChange): boolean =>
  ownLine.type === 'lastStep' &&
  change.type === 'deleted' &&
  change.stepId === ownLine.lastStep.id

export const applyChangeToOwnLine = (
  ownLine: OwnLineState,
  change: StepChange,
): OwnLineState => {
  if (ownLine.type !== 'lastStep') {
    return ownLine
  }

  const lastStep = applyStoryChange(ownLine.lastStep, change)

  if (!lastStep) {
    return { type: 'loading' }
  }

  return { type: 'lastStep', lastStep }
}
