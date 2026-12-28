import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { LineRow, type LinePosition } from '../line'
import { NewStepMeta } from './NewStepMeta'
import { ShareErrorNotice } from './ShareErrorNotice'
import { StepContentInput } from './StepContentInput'
import { getWritingRowLine } from './writingRowLine'
import type { NewStepOpeningController } from '../../hooks/create/useNewStepOpening'
import type { Theme } from '../../constants/theme'

interface NewStepWritingRowProps {
  newStep: NewStepOpeningController
  position: LinePosition
  hasStepAbove: boolean
  onShare: () => void
  onChooseAudience: () => void
}

/** The open end of the line, where the step is written. */
export const NewStepWritingRow: React.FC<NewStepWritingRowProps> = ({
  newStep,
  position,
  hasStepAbove,
  onShare,
  onChooseAudience,
}) => {
  const styles = useThemedStyles(createStyles)
  const {
    values,
    changeValues,
    changeInspiration,
    stepTexts,
    sharing,
    isPrivateJourney,
    isShareEnabled,
    isDisabled,
  } = newStep
  const { enters, marker } = getWritingRowLine({ hasStepAbove, isSharing: sharing.isSharing })

  return (
    <LineRow
      position={position}
      enters={enters}
      leaves="open"
      marker={marker}
      markerTop={12}
      style={[styles.row, !hasStepAbove && styles.lineStart]}
    >
      <NewStepMeta
        values={values}
        isPrivateJourney={isPrivateJourney}
        isDisabled={isDisabled}
        onChooseAudience={onChooseAudience}
      />
      {values.content === '' && (
        // The field is named by the question already
        <Text aria-hidden style={styles.question}>
          {stepTexts.question}
        </Text>
      )}
      <StepContentInput
        content={values.content}
        onChangeContent={(content) => changeValues({ content })}
        question={stepTexts.question}
        isDisabled={isDisabled}
      />
      {sharing.shareFailureReason && (
        <ShareErrorNotice
          reason={sharing.shareFailureReason}
          shareFailedMessage={stepTexts.shareFailedMessage}
          onRetry={onShare}
          isRetryDisabled={!isShareEnabled}
          onRemoveInspiration={() => changeInspiration(null)}
          isRemoveDisabled={isDisabled}
        />
      )}
    </LineRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexGrow: 1,
    },
    lineStart: {
      marginTop: 4,
    },
    question: {
      ...theme.typography.question,
      color: theme.colors.primaryText,
    },
  })
