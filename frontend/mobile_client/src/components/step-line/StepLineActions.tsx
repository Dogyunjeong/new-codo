import React from 'react'
import { StepActionsInTwoRows } from './StepActionsInTwoRows'
import type { StepLineActionsProps } from './stepLineActionTypes'

/** Relate, I'm With You, comments and save. Without any callback, such as on an own step, there is nothing. */
export const StepLineActions: React.FC<StepLineActionsProps> = (actionsProps) => {
  const { onWithYouPress, onCommentPress, onSavePress, onRelatePress } = actionsProps

  if (!onWithYouPress && !onCommentPress && !onSavePress && !onRelatePress) {
    return null
  }

  return <StepActionsInTwoRows {...actionsProps} />
}
