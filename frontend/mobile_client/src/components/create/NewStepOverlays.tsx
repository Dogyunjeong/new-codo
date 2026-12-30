import React from 'react'
import type { NewStepOpeningController } from '../../hooks/create/useNewStepOpening'
import { StepDateSheet } from '../step-date/StepDateSheet'
import { isSameCalendarDay, toCalendarDay } from '../step-date/calendarDay'
import { StepVisibilitySheet } from '../step-visibility/StepVisibilitySheet'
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
    stepsAround,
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

  /** Today is stored as null, so a draft shared days later gets the day it is shared. */
  const handleChangeDate = (date: Date) => {
    const isToday = isSameCalendarDay(toCalendarDay(date), toCalendarDay(new Date()))

    changeValues({ happenedAt: isToday ? null : date })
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
      <StepVisibilitySheet
        isVisible={openPicker === 'audience'}
        isPrivate={values.isPrivate}
        onChangeIsPrivate={(isPrivate) => changeValues({ isPrivate })}
        onClose={onClosePicker}
      />
      <StepDateSheet
        isVisible={openPicker === 'date'}
        date={values.happenedAt ?? new Date()}
        earlierStepDate={stepsAround.previousStep?.happenedAt}
        laterStepDate={stepsAround.nextStep?.happenedAt}
        onChangeDate={handleChangeDate}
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
