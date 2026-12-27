import React from 'react'
import type { NewStepOpeningController } from '../../hooks/create/useNewStepOpening'
import { AddLinkDialog } from './AddLinkDialog'
import { InspirationPickerSheet } from './InspirationPickerSheet'
import { JourneyPickerSheet } from './JourneyPickerSheet'
import { LeaveStepDialog } from './LeaveStepDialog'
import type { NewStepPicker } from './newStepTypes'

interface NewStepOverlaysProps {
  newStep: NewStepOpeningController
  openPicker: NewStepPicker | null
  onClosePicker: () => void
}

/** The sheets and dialogs of the New Step modal. At most one is open. */
export const NewStepOverlays: React.FC<NewStepOverlaysProps> = ({
  newStep: {
    values,
    changeValues,
    journey,
    journeysState,
    chooseJourney,
    changeInspiration,
    photos,
    detour,
    leaving,
  },
  openPicker,
  onClosePicker,
}) => {
  const handleConfirmLink = (linkUrl: string) => {
    changeValues({ linkUrl })
    onClosePicker()
  }

  return (
    <>
      <JourneyPickerSheet
        isVisible={openPicker === 'journey'}
        journeys={journeysState.journeys}
        selectedJourneyId={journey?.id ?? null}
        onSelect={chooseJourney}
        onCreateJourney={detour.openJourneyFormFromSheet}
        onClose={onClosePicker}
      />
      <AddLinkDialog
        isVisible={openPicker === 'link'}
        initialLinkUrl={values.linkUrl}
        onConfirm={handleConfirmLink}
        onCancel={onClosePicker}
      />
      <InspirationPickerSheet
        isVisible={openPicker === 'inspiration'}
        onSelect={changeInspiration}
        onClose={onClosePicker}
      />
      <LeaveStepDialog
        isVisible={leaving.isAskingToLeave}
        isKeepingDraft={leaving.isKeepingDraft}
        isAddingPhotos={photos.isAddingPhotos}
        hasDraftFailed={leaving.hasDraftFailed}
        onKeepDraft={leaving.keepDraft}
        onDiscard={leaving.discardStep}
        onKeepEditing={leaving.keepEditing}
      />
    </>
  )
}
