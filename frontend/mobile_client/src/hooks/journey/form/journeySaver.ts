import type { UpdateJourneyRequest } from '@base/shared-types'
import { ProfileService } from '../../../services/ProfileService'
import { getChangedJourneyFields, JourneyFormValues, trimJourneyTexts } from './journeyFormValues'
import { createJourneyWriteQueue, getJourneyWriteQueue } from './journeyWriteQueue'

export interface SavedJourney {
  journeyId: string
  values: JourneyFormValues
}

interface StoredJourney {
  journeyId: string
  /** More than one when the connection was lost in an update: any of them may be stored. */
  possibleValues: JourneyFormValues[]
}

export interface JourneySaver {
  /**
   * Resolves with the journey's id. Safe to call again after a failure, and also
   * while an earlier save is still waiting for a connection.
   */
  save: (values: JourneyFormValues) => Promise<string>
  /**
   * Takes back whatever the saves so far have stored or will still store: deletes
   * the journey they created, or writes the opened values back. Needs no open form.
   */
  undoSaves: () => void
}

const UNDO_ATTEMPTS_COUNT = 30
const UNDO_RETRY_DELAY_MS = 10_000

const wait = (durationMs: number) => new Promise((resolve) => setTimeout(resolve, durationMs))

/** The write may have arrived all the same. After any other error it did not. */
const isConnectionLost = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === 'unavailable'

const getFieldsToWrite = (
  { possibleValues }: StoredJourney,
  values: JourneyFormValues
): UpdateJourneyRequest =>
  Object.assign(
    {},
    ...possibleValues.map((storedValues) => getChangedJourneyFields(storedValues, values))
  )

/** `openedJourney` is the journey being edited; without it the first save creates one. */
export const createJourneySaver = (openedJourney?: SavedJourney): JourneySaver => {
  const writeQueue = openedJourney
    ? getJourneyWriteQueue(openedJourney.journeyId)
    : createJourneyWriteQueue()
  let storedJourney: StoredJourney | undefined = openedJourney && {
    journeyId: openedJourney.journeyId,
    possibleValues: [openedJourney.values],
  }

  const createJourney = async (values: JourneyFormValues): Promise<string> => {
    const { id } = await ProfileService.getInstance().createJourney(trimJourneyTexts(values))
    storedJourney = { journeyId: id, possibleValues: [values] }
    return id
  }

  const updateJourney = async (
    journey: StoredJourney,
    values: JourneyFormValues
  ): Promise<string> => {
    const { journeyId, possibleValues } = journey
    const fieldsToWrite = getFieldsToWrite(journey, values)

    if (Object.keys(fieldsToWrite).length === 0) {
      return journeyId
    }

    try {
      await ProfileService.getInstance().updateJourney(journeyId, fieldsToWrite)
    } catch (error) {
      if (isConnectionLost(error)) {
        storedJourney = { journeyId, possibleValues: [...possibleValues, values] }
      }

      throw error
    }

    storedJourney = { journeyId, possibleValues: [values] }
    return journeyId
  }

  /** False when it is worth trying again. */
  const tryToUndoSaves = async (): Promise<boolean> => {
    if (!storedJourney) {
      return true
    }

    if (!openedJourney) {
      return ProfileService.getInstance().deleteJourney(storedJourney.journeyId)
    }

    try {
      await updateJourney(storedJourney, openedJourney.values)
      return true
    } catch (error) {
      return !isConnectionLost(error)
    }
  }

  const undoSavesWithRetries = async (attemptsLeft: number): Promise<void> => {
    const isUndone = await tryToUndoSaves()

    if (isUndone || attemptsLeft <= 1) {
      return
    }

    await wait(UNDO_RETRY_DELAY_MS)
    await undoSavesWithRetries(attemptsLeft - 1)
  }

  return {
    // One write after the other, each time only what is still different. So one form
    // never creates two journeys, however often the person tries again.
    save: (values) =>
      writeQueue.add(() =>
        storedJourney ? updateJourney(storedJourney, values) : createJourney(values)
      ),
    undoSaves: () => {
      writeQueue.add(() => undoSavesWithRetries(UNDO_ATTEMPTS_COUNT))
    },
  }
}
