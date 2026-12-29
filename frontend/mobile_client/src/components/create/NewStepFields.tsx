import React, { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { InspirationSection } from './InspirationSection'
import { JourneySelector } from './JourneySelector'
import { MomentSelector } from './MomentSelector'
import { NewStepAttachments } from './NewStepAttachments'
import { NewStepDetails } from './NewStepDetails'
import { NewStepWriting } from './NewStepWriting'
import { ReminderNote } from './ReminderNote'
import type { NewStepOpeningController } from '../../hooks/create/useNewStepOpening'
import type { NewStepPicker } from './newStepTypes'
import type { Theme } from '../../constants/theme'

interface NewStepFieldsProps {
  newStep: NewStepOpeningController
  /** False while the toolbar stands above the keyboard */
  mediaToolbar: ReactNode
  onChangeTextFocus: (isTextFocused: boolean) => void
  onOpenPicker: (picker: NewStepPicker) => void
  onShare: () => void
}

/** Everything to fill in, from top to bottom. */
export const NewStepFields: React.FC<NewStepFieldsProps> = ({
  newStep,
  mediaToolbar,
  onChangeTextFocus,
  onOpenPicker,
  onShare,
}) => {
  const styles = useThemedStyles(createStyles)
  const { values, changeValues, isDisabled } = newStep

  return (
    <>
      <JourneySelector
        journey={newStep.journey}
        journeysState={newStep.journeysState}
        onPress={() => onOpenPicker('journey')}
        onCreateJourney={newStep.detour.openJourneyForm}
        isDisabled={isDisabled}
      />
      <NewStepWriting
        newStep={newStep}
        onChangeFocus={onChangeTextFocus}
        onChooseAudience={() => onOpenPicker('audience')}
        onShare={onShare}
      />
      <View style={styles.sections}>
        <NewStepAttachments newStep={newStep} mediaToolbar={mediaToolbar} />
        <MomentSelector
          moment={values.moment}
          onChangeMoment={(moment) => changeValues({ moment })}
          isDisabled={isDisabled}
        />
        <InspirationSection
          inspiration={values.inspiration}
          onAdd={() => onOpenPicker('inspiration')}
          onRemove={() => newStep.changeInspiration(null)}
          isDisabled={isDisabled}
        />
        <NewStepDetails
          values={values}
          changeValues={changeValues}
          isDisabled={isDisabled}
          onChooseDay={() => onOpenPicker('date')}
        />
        <ReminderNote />
      </View>
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    sections: {
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.lg,
    },
  })
