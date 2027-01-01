import { failWhenTooSlow } from '../../saving/failWhenTooSlow'
import { getWriteQueue } from '../../saving/writeQueue'

const SAVE_TIMEOUT_MS = 10_000

interface FlagToSave {
  /** Writes to the same document wait for each other. */
  documentPath: string
  isOn: boolean
  writeFlag: (isOn: boolean) => Promise<void>
}

/**
 * A save that takes too long counts as failed, but may still arrive. So after a
 * failure the opposite is written, and the flag ends up as the screen shows it.
 * The queue makes that undo wait for the late save, and a next try for the undo.
 */
export const saveFlagOrUndo = async ({ documentPath, isOn, writeFlag }: FlagToSave) => {
  const writeQueue = getWriteQueue(documentPath)
  const writeInTurn = (isOnNow: boolean) => writeQueue.add(() => writeFlag(isOnNow))

  try {
    await failWhenTooSlow(writeInTurn(isOn), SAVE_TIMEOUT_MS)
  } catch (error) {
    writeInTurn(!isOn).catch(() => undefined)
    throw error
  }
}
