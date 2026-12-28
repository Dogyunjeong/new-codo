import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getLinePosition } from '../line'
import { YourLastStepRow } from '../step-line'
import { createTestIds } from './createTestIds'
import { JourneySelector } from './JourneySelector'
import { NewStepInspiration } from './NewStepInspiration'
import { NewStepWritingRow } from './NewStepWritingRow'
import type { NewStepOpeningController } from '../../hooks/create/useNewStepOpening'
import type { NewStepPicker } from './newStepTypes'
import type { Theme } from '../../constants/theme'

interface NewStepStoryProps {
  newStep: NewStepOpeningController
  onOpenPicker: (picker: NewStepPicker) => void
  onShare: () => void
}

/** The journey's line from the last step, past what inspired the new one, to the open end. */
export const NewStepStory: React.FC<NewStepStoryProps> = ({ newStep, onOpenPicker, onShare }) => {
  const styles = useThemedStyles(createStyles)
  const {
    values,
    journey,
    journeysState,
    stepsAround,
    changeInspiration,
    isInspirationLoading,
    hasInspirationFailed,
    detour,
    isDisabled,
  } = newStep
  const { previousStep } = stepsAround
  const hasStepAbove = previousStep !== null
  const position = getLinePosition(values.moment)

  return (
    <View style={styles.story}>
      <View style={styles.journey}>
        <JourneySelector
          journey={journey}
          journeysState={journeysState}
          onPress={() => onOpenPicker('journey')}
          onCreateJourney={detour.openJourneyForm}
          isDisabled={isDisabled}
        />
      </View>
      {previousStep && (
        <YourLastStepRow
          testID={createTestIds.lastStep}
          text={previousStep.excerpt}
          hasPhotos={previousStep.hasPhotos}
          date={previousStep.happenedAt}
          isPrivate={previousStep.isPrivate}
          isBeforeBackDatedStep={values.happenedAt !== null}
          moment={previousStep.moment}
          isMilestone={previousStep.isMilestone}
          leaves={position}
        />
      )}
      <NewStepInspiration
        inspiration={values.inspiration}
        isLoading={isInspirationLoading}
        hasFailed={hasInspirationFailed}
        position={position}
        hasStepAbove={hasStepAbove}
        onRemove={() => changeInspiration(null)}
        isDisabled={isDisabled}
      />
      <NewStepWritingRow
        newStep={newStep}
        position={position}
        hasStepAbove={hasStepAbove}
        onShare={onShare}
        onChooseAudience={() => onOpenPicker('audience')}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    story: {
      flexGrow: 1,
      flexShrink: 0,
      minHeight: 361,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    journey: {
      marginTop: theme.spacing.md,
    },
  })
