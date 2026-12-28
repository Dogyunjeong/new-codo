import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAddStepModal } from '../../contexts/AddStepModalContext'
import { getNewStepTexts } from './getNewStepTexts'
import { getJourneyChange, isStepSavedPrivately } from './stepPrivacy'
import { useInspirationPreset } from './useInspirationPreset'
import { useJourneyFormDetour } from './useJourneyFormDetour'
import { useJourneysForNewStep } from './useJourneysForNewStep'
import { useKeepDraftInBackground } from './useKeepDraftInBackground'
import { useLeaveStep } from './useLeaveStep'
import { useNewStepForm } from './useNewStepForm'
import { useShareStep } from './useShareStep'
import { useStepPhotos } from './useStepPhotos'
import { useStepsAround } from './useStepsAround'

export type NewStepOpeningController = ReturnType<typeof useNewStepOpening>

/** The form of one opening of the New Step modal, with all that can be done with it. */
export const useNewStepOpening = (userId: string) => {
  const { t } = useTranslation()
  const { isModalVisible, modalParams } = useAddStepModal()
  const [presets] = useState(modalParams)

  const journeysState = useJourneysForNewStep()
  const form = useNewStepForm({
    userId,
    journeys: journeysState.journeys,
    presetJourneyId: presets.journeyId,
    presetInspirationStepId: presets.inspiredByStepId,
  })
  const { values, journey, hasContent, changeValues } = form

  // Not `stepsAround`: that is also empty while it loads and when it could not be loaded.
  const isFirstStep = journey?.stepsCount === 0
  const isPrivateJourney = journey?.isPrivate ?? false
  const isSavedPrivately = isStepSavedPrivately(values.isPrivate, journey)
  const stepsAround = useStepsAround(journey?.id ?? null, values.happenedAt, form.stepId)

  const chooseJourney = useCallback(
    (journeyId: string) => changeValues(getJourneyChange(journeyId, journey, hasContent)),
    [changeValues, journey, hasContent]
  )

  const photos = useStepPhotos({
    photoUris: values.photoUris,
    onChangePhotoUris: (photoUris) => changeValues({ photoUris }),
  })
  const inspirationPreset = useInspirationPreset({
    stepId: presets.inspiredByStepId,
    onLoaded: form.applyInspirationPreset,
  })
  const detour = useJourneyFormDetour({
    journeys: journeysState.journeys,
    reloadJourneys: journeysState.reload,
    onJourneyCreated: chooseJourney,
  })
  const sharing = useShareStep({
    userId,
    stepId: form.stepId,
    journeyId: journey?.id ?? null,
    values,
    isSavedPrivately,
  })
  const draft = {
    ...values,
    stepId: form.stepId,
    journeyId: form.draftJourneyId,
    // The draft can come back in another journey, so it remembers a private one's privacy.
    isPrivate: isSavedPrivately,
  }
  const leaving = useLeaveStep({
    userId,
    draft,
    hasContent: hasContent || photos.isAddingPhotos,
    isStoredDraftRead: form.isStoredDraftRead,
    isClosingBlocked: sharing.isSharing || detour.isFormLocked,
  })

  useKeepDraftInBackground({
    userId,
    draft,
    // Sharing with a bad connection can take minutes, so it keeps the draft too. After
    // closing, this form stays in memory but must not bring its draft back.
    isEnabled: isModalVisible && hasContent && !sharing.isStepShared && !leaving.isLeaving,
  })

  const isInspirationLoading = inspirationPreset.isLoading && !form.isInspirationChanged
  const isWaitingForChoice =
    isInspirationLoading || photos.isAddingPhotos || detour.isChoosingJourney
  // On iOS the form stays on screen for a moment while the modal is on its way out.
  const isGoingAway = !isModalVisible || leaving.isLeaving || detour.isFormLocked

  return {
    isOnScreen: isModalVisible && !detour.isAway,
    values,
    changeValues,
    journey,
    journeysState,
    chooseJourney,
    stepsAround,
    isFirstStep,
    isPrivateJourney,
    isSavedPrivately,
    stepTexts: getNewStepTexts(
      {
        isFirstStep,
        isSavedPrivately,
        inspiration: values.inspiration,
        lastStepAt: journey?.lastStepAt ?? null,
      },
      t
    ),
    changeInspiration: form.changeInspiration,
    isInspirationLoading,
    hasInspirationFailed: inspirationPreset.hasFailed && !form.isInspirationChanged,
    photos,
    detour,
    sharing,
    leaving,
    isShareEnabled: journey !== null && form.hasText && !isWaitingForChoice && !isGoingAway,
    isCloseDisabled: sharing.isSharing || isGoingAway,
    isDisabled: sharing.isSharing || isGoingAway || !form.isReady,
  }
}
