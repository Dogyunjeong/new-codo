import React from 'react'
import { useTranslation } from 'react-i18next'
import { testIds } from '../../constants/testIds'
import { Button } from './Button'
import { StateNotice } from './StateNotice'

interface ErrorStateProps {
  title: string
  onRetry: () => void
  testID?: string
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  onRetry,
  testID = testIds.common.errorView,
}) => {
  const { t } = useTranslation()

  return (
    <StateNotice
      testID={testID}
      iconName="triangle-exclamation"
      title={title}
      message={t('common.error.message')}
      isAlert
      action={
        <Button
          testID={testIds.common.retryButton}
          title={t('common.actions.tryAgain')}
          variant="outline"
          onPress={onRetry}
        />
      }
    />
  )
}
