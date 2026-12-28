import { loadOwnLine } from './loadOwnLine'
import { applyChangeToOwnLine, OwnLineState } from './ownLineState'
import type { StepChangeRecord } from './stepChangeRecord'

/** The reader's own line, with the changes made while it was loading. */
export const loadCurrentOwnLine = async (
  currentUserId: string,
  stepChangeRecord: StepChangeRecord,
): Promise<OwnLineState> => {
  const getChangesDuringLoad = stepChangeRecord.trackChanges()
  const loadedLine: OwnLineState = await loadOwnLine(currentUserId)
  const currentLine = getChangesDuringLoad().reduce(applyChangeToOwnLine, loadedLine)

  // The loaded last step was deleted in the meantime, so another one is the last now.
  if (currentLine.type === 'loading') {
    return loadCurrentOwnLine(currentUserId, stepChangeRecord)
  }

  return currentLine
}
