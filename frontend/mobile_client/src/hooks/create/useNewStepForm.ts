import type { JourneySummary, StepInspiration } from '@base/shared-types'
import { useCallback, useEffect, useState } from 'react'
import {
  EMPTY_NEW_STEP_FORM_VALUES,
  NewStepFormValues,
} from '../../components/create/newStepTypes'
import { getLastUsedJourneyId } from './lastUsedJourney'
import { loadNewStepDraft } from './newStepDraftStorage'

interface UseNewStepFormOptions {
  userId: string
  journeys: JourneySummary[]
  /** The journey the modal was opened from */
  presetJourneyId?: string
  /** The step the modal was opened from. Its details arrive through `applyInspirationPreset`. */
  presetInspirationStepId?: string
}

interface NewStepFormState {
  values: NewStepFormValues
  /** Turns true once a kept draft is filled in, so it can't replace something just typed. */
  isReady: boolean
  isStoredDraftRead: boolean
  /** Journeys to start on, best first. Some may no longer exist. */
  suggestedJourneyIds: string[]
  isInspirationChanged: boolean
}

const INITIAL_FORM_STATE: NewStepFormState = {
  values: EMPTY_NEW_STEP_FORM_VALUES,
  isReady: false,
  isStoredDraftRead: false,
  suggestedJourneyIds: [],
  isInspirationChanged: false,
}

const isJourneyId = (journeyId: string | null | undefined): journeyId is string =>
  Boolean(journeyId)

const findJourney = (
  journeys: JourneySummary[],
  preferredJourneyIds: string[]
): JourneySummary | null => {
  const preferredJourneys = preferredJourneyIds.flatMap((journeyId) =>
    journeys.filter((journey) => journey.id === journeyId)
  )

  return preferredJourneys[0] ?? journeys[0] ?? null
}

/** Everything the person fills in, from opening the modal until it closes for good. */
export const useNewStepForm = ({
  userId,
  journeys,
  presetJourneyId,
  presetInspirationStepId,
}: UseNewStepFormOptions) => {
  const [form, setForm] = useState(INITIAL_FORM_STATE)
  const { values, isReady, isStoredDraftRead, suggestedJourneyIds, isInspirationChanged } = form

  useEffect(() => {
    let isCurrent = true

    const fillInForm = async () => {
      const [{ draft, isStorageRead }, lastUsedJourneyId] = await Promise.all([
        loadNewStepDraft(userId),
        getLastUsedJourneyId(userId),
      ])

      if (!isCurrent) {
        return
      }

      setForm((currentForm) => {
        const restoredValues = draft ?? currentForm.values

        return {
          ...currentForm,
          values: {
            ...restoredValues,
            // Only the person's own choice goes here; the draft's journey is a suggestion.
            journeyId: null,
            // The preset may already have arrived.
            inspiration: presetInspirationStepId
              ? currentForm.values.inspiration
              : restoredValues.inspiration,
          },
          isReady: true,
          isStoredDraftRead: isStorageRead,
          suggestedJourneyIds: [presetJourneyId, draft?.journeyId, lastUsedJourneyId].filter(
            isJourneyId
          ),
        }
      })
    }

    fillInForm()

    return () => {
      isCurrent = false
    }
  }, [userId, presetJourneyId, presetInspirationStepId])

  const changeValues = useCallback(
    (changedValues: Partial<NewStepFormValues>) =>
      setForm((currentForm) => ({
        ...currentForm,
        values: { ...currentForm.values, ...changedValues },
      })),
    []
  )

  const changeInspiration = useCallback(
    (inspiration: StepInspiration | null) =>
      setForm((currentForm) => ({
        ...currentForm,
        values: { ...currentForm.values, inspiration },
        isInspirationChanged: true,
      })),
    []
  )

  const applyInspirationPreset = useCallback(
    (inspiration: StepInspiration) =>
      setForm((currentForm) => {
        if (currentForm.isInspirationChanged) {
          return currentForm
        }

        return { ...currentForm, values: { ...currentForm.values, inspiration } }
      }),
    []
  )

  const preferredJourneyIds = [values.journeyId, ...suggestedJourneyIds].filter(isJourneyId)
  const journey = isReady ? findJourney(journeys, preferredJourneyIds) : null
  const hasText = values.content.trim().length > 0

  return {
    values,
    journey,
    /** While the journeys are not loaded, a draft keeps the journey it had. */
    draftJourneyId: journey?.id ?? preferredJourneyIds[0] ?? null,
    isReady,
    /** A stored draft, if there was one, is now in the form. */
    isStoredDraftRead,
    isInspirationChanged,
    hasText,
    /** Worth asking about before closing. Choices that take one tap to repeat don't count. */
    hasContent: hasText || values.photoUris.length > 0 || values.linkUrl !== null,
    changeValues,
    changeInspiration,
    applyInspirationPreset,
  }
}
