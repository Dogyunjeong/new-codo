import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { InspirationPresetStatus } from './InspirationPresetStatus'
import { NewStepAudience } from './NewStepAudience'
import { ShareErrorNotice } from './ShareErrorNotice'
import { StepContentInput } from './StepContentInput'
import type { NewStepOpeningController } from '../../hooks/create/useNewStepOpening'
import type { Theme } from '../../constants/theme'

interface NewStepWritingProps {
  newStep: NewStepOpeningController
  onChangeFocus: (isFocused: boolean) => void
  onChooseAudience: () => void
  onShare: () => void
}

/** The words of the step, below who will see them. */
export const NewStepWriting: React.FC<NewStepWritingProps> = ({
  newStep,
  onChangeFocus,
  onChooseAudience,
  onShare,
}) => {
  const styles = useThemedStyles(createStyles)
  const {
    values,
    changeValues,
    changeInspiration,
    shareTexts,
    sharing,
    isPrivateJourney,
    isShareEnabled,
    isDisabled,
  } = newStep
  const hasAttachments = values.photoUris.length > 0 || values.linkUrl !== null

  return (
    <View>
      <InspirationPresetStatus
        isLoading={newStep.isInspirationLoading}
        hasFailed={newStep.hasInspirationFailed}
      />
      <View style={styles.audience}>
        <NewStepAudience
          isPrivate={values.isPrivate}
          isPrivateJourney={isPrivateJourney}
          isDisabled={isDisabled}
          onPress={onChooseAudience}
        />
      </View>
      <StepContentInput
        content={values.content}
        onChangeContent={(content) => changeValues({ content })}
        onChangeFocus={onChangeFocus}
        isCompact={hasAttachments}
        isDisabled={isDisabled}
      />
      {sharing.shareFailureReason && (
        <View style={styles.shareError}>
          <ShareErrorNotice
            reason={sharing.shareFailureReason}
            shareFailedMessage={shareTexts.shareFailedMessage}
            onRetry={onShare}
            isRetryDisabled={!isShareEnabled}
            onRemoveInspiration={() => changeInspiration(null)}
            isRemoveDisabled={isDisabled}
          />
        </View>
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // Lines up with the text field below. The button needs the space on top to be pressed.
    audience: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 40,
      paddingTop: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xxxl,
    },
    shareError: {
      paddingHorizontal: theme.spacing.lg,
    },
  })
