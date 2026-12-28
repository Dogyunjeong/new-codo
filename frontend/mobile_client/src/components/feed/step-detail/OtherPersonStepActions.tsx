import type { StepOnLine } from '@base/shared-types'
import React from 'react'
import { feedTestIds } from '../feedTestIds'
import { useStepActions } from '../../../hooks/feed/useStepActions'
import type { LineExit } from '../../line'
import { StepLineActions } from '../../step-line'
import { getPersonName } from '../personNames'
import { stepDetailTestIds } from './stepDetailTestIds'

interface OtherPersonStepActionsProps {
  step: StepOnLine
  leaves: LineExit
  onCommentPress: () => void
  onRelatePress: () => void
}

/** I'm With You, comment and save, with Relate under them. */
export const OtherPersonStepActions: React.FC<OtherPersonStepActionsProps> = ({
  step,
  leaves,
  onCommentPress,
  onRelatePress,
}) => {
  const { toggleStepLiked, toggleStepSaved } = useStepActions()

  return (
    <StepLineActions
      layout="twoRows"
      authorName={getPersonName(step.author)}
      moment={step.moment}
      leaves={leaves}
      isWithYou={step.isLikedByMe}
      onWithYouPress={() => toggleStepLiked(step)}
      commentsCount={step.commentsCount}
      onCommentPress={onCommentPress}
      isSaved={step.isSavedByMe}
      onSavePress={() => toggleStepSaved(step)}
      onRelatePress={onRelatePress}
      testIDs={{
        withYou: feedTestIds.stepDetail.likeButton,
        comment: feedTestIds.stepDetail.commentButton,
        save: feedTestIds.stepDetail.saveButton,
        relate: stepDetailTestIds.relateButton,
      }}
    />
  )
}
