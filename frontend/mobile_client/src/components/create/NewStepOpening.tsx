import React, { useCallback, useState } from 'react'
import { Keyboard, StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useAddStepModal } from '../../contexts/AddStepModalContext'
import { useInspirationPreset } from '../../hooks/create/useInspirationPreset'
import { useJourneyFormDetour } from '../../hooks/create/useJourneyFormDetour'
import { useKeepDraftInBackground } from '../../hooks/create/useKeepDraftInBackground'
import { useLeaveStep } from '../../hooks/create/useLeaveStep'
import { useMyJourneys } from '../../hooks/create/useMyJourneys'
import { useNewStepForm } from '../../hooks/create/useNewStepForm'
import { useShareStep } from '../../hooks/create/useShareStep'
import { useStepPhotos } from '../../hooks/create/useStepPhotos'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { AddLinkDialog } from './AddLinkDialog'
import { CreateStepHeader } from './CreateStepHeader'
import { InspirationPickerSheet } from './InspirationPickerSheet'
import { InspirationSection } from './InspirationSection'
import { JourneyPickerSheet } from './JourneyPickerSheet'
import { JourneySelector } from './JourneySelector'
import { LeaveStepDialog } from './LeaveStepDialog'
import { MediaToolbar } from './MediaToolbar'
import { MilestoneSwitch } from './MilestoneSwitch'
import { MomentSelector } from './MomentSelector'
import { NewStepModalFrame } from './NewStepModalFrame'
import { ReminderNote } from './ReminderNote'
import { ShareErrorNotice } from './ShareErrorNotice'
import { StepContentInput } from './StepContentInput'
import { StepLinkRow } from './StepLinkRow'
import { StepPhotoStrip } from './StepPhotoStrip'

type Picker = 'journey' | 'link' | 'inspiration'

interface NewStepOpeningProps {
  userId: string
}

/**
 * One opening of the New Step modal, with everything filled in during it. The
 * state lives outside the <Modal>, so it survives while the modal is hidden for
 * the journey form.
 */
export const NewStepOpening: React.FC<NewStepOpeningProps> = ({ userId }) => {
  const styles = useThemedStyles(createStyles)
  const { isModalVisible, modalParams } = useAddStepModal()
  const [presets] = useState(modalParams)
  const [openPicker, setOpenPicker] = useState<Picker | null>(null)

  const journeysState = useMyJourneys()
  const form = useNewStepForm({
    userId,
    journeys: journeysState.journeys,
    presetJourneyId: presets.journeyId,
    presetInspirationStepId: presets.inspiredByStepId,
  })
  const { values, journey, changeValues } = form

  const chooseJourney = useCallback(
    (journeyId: string) => changeValues({ journeyId }),
    [changeValues]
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
  })
  const draft = { ...values, stepId: form.stepId, journeyId: form.draftJourneyId }
  const leaving = useLeaveStep({
    userId,
    draft,
    hasContent: form.hasContent || photos.isAddingPhotos,
    isStoredDraftRead: form.isStoredDraftRead,
    isClosingBlocked: sharing.isSharing || detour.isFormLocked,
  })

  useKeepDraftInBackground({
    userId,
    draft,
    // Sharing with a bad connection can take minutes, so it keeps the draft too. After
    // closing, this form stays in memory but must not bring its draft back.
    isEnabled: isModalVisible && form.hasContent && !sharing.isStepShared && !leaving.isLeaving,
  })

  const isInspirationLoading = inspirationPreset.isLoading && !form.isInspirationChanged
  const isWaitingForChoice =
    isInspirationLoading || photos.isAddingPhotos || detour.isChoosingJourney
  // On iOS the form stays on screen for a moment while the modal is on its way out.
  const isGoingAway = !isModalVisible || leaving.isLeaving || detour.isFormLocked
  const isShareEnabled =
    journey !== null && form.hasText && !isWaitingForChoice && !isGoingAway
  const isDisabled = sharing.isSharing || isGoingAway || !form.isReady
  const hasAttachments = values.photoUris.length > 0 || values.linkUrl !== null

  const showPicker = (picker: Picker) => {
    Keyboard.dismiss()
    setOpenPicker(picker)
  }

  const closePicker = () => setOpenPicker(null)

  const handleShare = () => {
    Keyboard.dismiss()
    sharing.shareStep()
  }

  const handleRequestClose = () => {
    Keyboard.dismiss()
    leaving.requestClose()
  }

  const handleConfirmLink = (linkUrl: string) => {
    changeValues({ linkUrl })
    closePicker()
  }

  return (
    <NewStepModalFrame
      isVisible={isModalVisible && !detour.isAway}
      onRequestClose={handleRequestClose}
      header={
        <CreateStepHeader
          onClose={handleRequestClose}
          onShare={handleShare}
          isShareEnabled={isShareEnabled}
          isSharing={sharing.isSharing}
          isCloseDisabled={sharing.isSharing || isGoingAway}
        />
      }
      footer={
        sharing.shareFailureReason && (
          <ShareErrorNotice
            reason={sharing.shareFailureReason}
            onRetry={handleShare}
            isRetryDisabled={!isShareEnabled}
            onRemoveInspiration={() => form.changeInspiration(null)}
            isRemoveDisabled={isDisabled}
          />
        )
      }
      overlays={
        <>
          <JourneyPickerSheet
            isVisible={openPicker === 'journey'}
            journeys={journeysState.journeys}
            selectedJourneyId={journey?.id ?? null}
            onSelect={chooseJourney}
            onCreateJourney={detour.openJourneyFormFromSheet}
            onClose={closePicker}
          />
          <AddLinkDialog
            isVisible={openPicker === 'link'}
            initialLinkUrl={values.linkUrl}
            onConfirm={handleConfirmLink}
            onCancel={closePicker}
          />
          <InspirationPickerSheet
            isVisible={openPicker === 'inspiration'}
            onSelect={form.changeInspiration}
            onClose={closePicker}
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
      }
    >
      <JourneySelector
        journey={journey}
        journeysState={journeysState}
        onPress={() => showPicker('journey')}
        onCreateJourney={detour.openJourneyForm}
        isDisabled={isDisabled}
      />
      <StepContentInput
        content={values.content}
        onChangeContent={(content) => changeValues({ content })}
        isCompact={hasAttachments}
        isDisabled={isDisabled}
      />
      <View style={styles.attachments}>
        {values.photoUris.length > 0 && (
          <StepPhotoStrip
            photoUris={values.photoUris}
            onRemovePhoto={photos.removePhoto}
            onPhotoUnavailable={photos.removeUnavailablePhoto}
            isDisabled={isDisabled}
          />
        )}
        {values.linkUrl !== null && (
          <StepLinkRow
            linkUrl={values.linkUrl}
            onRemove={() => changeValues({ linkUrl: null })}
            isDisabled={isDisabled}
          />
        )}
        <MediaToolbar
          photos={photos}
          onAddLink={() => showPicker('link')}
          isDisabled={isDisabled}
          contentLength={values.content.length}
        />
      </View>
      <MomentSelector
        moment={values.moment}
        onChangeMoment={(moment) => changeValues({ moment })}
        isDisabled={isDisabled}
      />
      <MilestoneSwitch
        isMilestone={values.isMilestone}
        onChangeMilestone={(isMilestone) => changeValues({ isMilestone })}
        isDisabled={isDisabled}
      />
      <InspirationSection
        inspiration={values.inspiration}
        isLoading={isInspirationLoading}
        hasFailed={inspirationPreset.hasFailed && !form.isInspirationChanged}
        onAdd={() => showPicker('inspiration')}
        onRemove={() => form.changeInspiration(null)}
        isDisabled={isDisabled}
      />
      <ReminderNote />
    </NewStepModalFrame>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    attachments: {
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
    },
  })
