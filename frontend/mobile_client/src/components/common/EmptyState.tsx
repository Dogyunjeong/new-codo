import React from 'react'
import { testIds } from '../../constants/testIds'
import { Button } from './Button'
import { StateNotice } from './StateNotice'

export interface EmptyStateProps {
  title: string
  message?: string
  /** A FontAwesome6 icon name */
  iconName?: string
  /** The button appears when both `actionLabel` and `onActionPress` are set. */
  actionLabel?: string
  onActionPress?: () => void
  /** The button's testID adds `-action-button` to it. */
  testID?: string
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  message,
  iconName = 'compass',
  actionLabel,
  onActionPress,
  testID = testIds.common.emptyState,
}) => {
  return (
    <StateNotice
      testID={testID}
      iconName={iconName}
      title={title}
      message={message}
      action={
        actionLabel &&
        onActionPress && (
          <Button
            testID={`${testID}-action-button`}
            title={actionLabel}
            onPress={onActionPress}
          />
        )
      }
    />
  )
}
