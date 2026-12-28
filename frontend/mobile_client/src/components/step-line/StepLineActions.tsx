import React from 'react'
import { StepActionsInOneRow } from './StepActionsInOneRow'
import { StepActionsInTwoRows } from './StepActionsInTwoRows'
import type { StepLineActionsProps } from './stepLineActionTypes'

interface StepLineActionsWithLayoutProps extends StepLineActionsProps {
  /** `oneRow` for a step among others, `twoRows` for a step on its own screen */
  layout: 'oneRow' | 'twoRows'
}

/** Relate, I'm With You, comments and save. Without any callback, such as on an own step, there is nothing. */
export const StepLineActions: React.FC<StepLineActionsWithLayoutProps> = ({
  layout,
  ...actionsProps
}) => {
  const { onWithYouPress, onCommentPress, onSavePress, onRelatePress } = actionsProps

  if (!onWithYouPress && !onCommentPress && !onSavePress && !onRelatePress) {
    return null
  }

  if (layout === 'oneRow') {
    return <StepActionsInOneRow {...actionsProps} />
  }

  return <StepActionsInTwoRows {...actionsProps} />
}
