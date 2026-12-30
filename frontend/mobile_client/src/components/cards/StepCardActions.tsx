import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { StyleSheet, View } from 'react-native'
import { StepReactionCounts } from './StepReactionCounts'
import { StepRelateButton } from './StepRelateButton'
import { StepSaveButton } from './StepSaveButton'

interface StepCardActionsProps {
  step: StepDetails
  isWithYouTextShown?: boolean
  onLikePress?: (step: StepDetails) => void
  onCommentPress?: (step: StepDetails) => void
  /** Save and Relate only show with their callback. */
  onSavePress?: (step: StepDetails) => void
  onRelatePress?: (step: StepDetails) => void
  testIDs: {
    likeButton: string
    commentButton: string
    saveButton: string
    relateButton: string
  }
}

/** What people can do with the step of a StepCard, in the row under its divider. */
export const StepCardActions: React.FC<StepCardActionsProps> = ({
  step,
  isWithYouTextShown,
  onLikePress,
  onCommentPress,
  onSavePress,
  onRelatePress,
  testIDs,
}) => (
  <>
    <StepReactionCounts
      step={step}
      onLikePress={onLikePress}
      onCommentPress={onCommentPress}
      likeButtonTestID={testIDs.likeButton}
      commentButtonTestID={testIDs.commentButton}
      isWithYouTextShown={isWithYouTextShown}
    />
    <View style={styles.saveAndRelate}>
      {onSavePress && (
        <StepSaveButton step={step} onPress={onSavePress} testID={testIDs.saveButton} />
      )}
      {onRelatePress && (
        <StepRelateButton onPress={() => onRelatePress(step)} testID={testIDs.relateButton} />
      )}
    </View>
  </>
)

const styles = StyleSheet.create({
  saveAndRelate: {
    flexDirection: 'row',
    alignItems: 'center',
    // At the end of the row, also when it wraps
    marginLeft: 'auto',
  },
})
