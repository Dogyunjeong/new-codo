import { ProfileService } from '../../../services/ProfileService'
import { getChangedJourneyFields, JourneyFormValues, trimJourneyTexts } from './journeyFormValues'

export interface SavedJourney {
  journeyId: string
  values: JourneyFormValues
}

export interface JourneySaver {
  /**
   * Resolves with the journey's id. Safe to call again after a failure, and also
   * while an earlier save is still waiting for a connection.
   */
  save: (values: JourneyFormValues) => Promise<string>
}

const createJourney = async (values: JourneyFormValues): Promise<SavedJourney> => {
  const { id } = await ProfileService.getInstance().createJourney(trimJourneyTexts(values))
  return { journeyId: id, values }
}

const updateJourney = async (
  savedJourney: SavedJourney,
  values: JourneyFormValues
): Promise<SavedJourney> => {
  const changedFields = getChangedJourneyFields(savedJourney.values, values)

  if (Object.keys(changedFields).length === 0) {
    return savedJourney
  }

  await ProfileService.getInstance().updateJourney(savedJourney.journeyId, changedFields)
  return { ...savedJourney, values }
}

/**
 * Writes one save after the other, each time only what is still different. So one
 * form never creates two journeys, however often the person tries again.
 */
export const createJourneySaver = (initiallySavedJourney?: SavedJourney): JourneySaver => {
  let savedJourney = initiallySavedJourney
  let previousWrite: Promise<unknown> = Promise.resolve()

  const writeWhatIsNew = async (values: JourneyFormValues): Promise<string> => {
    savedJourney = savedJourney
      ? await updateJourney(savedJourney, values)
      : await createJourney(values)

    return savedJourney.journeyId
  }

  const save = (values: JourneyFormValues): Promise<string> => {
    const write = previousWrite.then(() => writeWhatIsNew(values))
    // A failed write must not block the next one.
    previousWrite = write.catch(() => undefined)

    return write
  }

  return { save }
}
