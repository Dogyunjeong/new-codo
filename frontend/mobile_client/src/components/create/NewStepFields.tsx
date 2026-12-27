import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import type { NewStepOpeningController } from '../../hooks/create/useNewStepOpening'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { InspirationSection } from './InspirationSection'
import { JourneySelector } from './JourneySelector'
import { MediaToolbar } from './MediaToolbar'
import { MilestoneSwitch } from './MilestoneSwitch'
import { MomentSelector } from './MomentSelector'
import type { NewStepPicker } from './newStepTypes'
import { ReminderNote } from './ReminderNote'
import { StepContentInput } from './StepContentInput'
import { StepLinkRow } from './StepLinkRow'
import { StepPhotoStrip } from './StepPhotoStrip'

interface NewStepFieldsProps {
  newStep: NewStepOpeningController
  onOpenPicker: (picker: NewStepPicker) => void
}

/** Everything to fill in, from top to bottom. */
export const NewStepFields: React.FC<NewStepFieldsProps> = ({
  newStep: {
    values,
    changeValues,
    journey,
    journeysState,
    changeInspiration,
    isInspirationLoading,
    hasInspirationFailed,
    photos,
    detour,
    isDisabled,
  },
  onOpenPicker,
}) => {
  const styles = useThemedStyles(createStyles)
  const hasAttachments = values.photoUris.length > 0 || values.linkUrl !== null

  return (
    <>
      <JourneySelector
        journey={journey}
        journeysState={journeysState}
        onPress={() => onOpenPicker('journey')}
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
          onAddLink={() => onOpenPicker('link')}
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
        hasFailed={hasInspirationFailed}
        onAdd={() => onOpenPicker('inspiration')}
        onRemove={() => changeInspiration(null)}
        isDisabled={isDisabled}
      />
      <ReminderNote />
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    attachments: {
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
    },
  })
