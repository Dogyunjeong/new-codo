import React from 'react'
import { useTranslation } from 'react-i18next'
import { testIds } from '../../constants/testIds'
import { Button } from './Button'
import { StateNotice } from './StateNotice'

export interface ErrorStateProps {
  title?: string
  message?: string
  /** Adds a "Try again" button. */
  onRetry?: () => void
  testID?: string
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  message,
  onRetry,
  testID = testIds.common.errorView,
}) => {
  const { t } = useTranslation()

  return (
    <StateNotice
      testID={testID}
      iconName="triangle-exclamation"
      title={title ?? t('common.error.title')}
      message={message ?? t('common.error.message')}
      isAlert
      action={
        onRetry && (
          <Button
            testID={testIds.common.retryButton}
            title={t('common.actions.tryAgain')}
            variant="outline"
            onPress={onRetry}
          />
        )
      }
    />
  )
}
