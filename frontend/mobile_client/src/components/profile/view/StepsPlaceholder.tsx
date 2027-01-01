import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'
import { ErrorState } from '../../common/ErrorState'
import { profileViewTestIds } from './profileViewTestIds'
import { StepSkeleton } from './StepSkeleton'

interface StepsPlaceholderProps {
  isLoaded: boolean
  hasFailed: boolean
  onRetry: () => void
  emptyNotice: ReactNode
}

/** Stands where the steps of a tab would be while there are none to show. */
export const StepsPlaceholder: React.FC<StepsPlaceholderProps> = ({
  isLoaded,
  hasFailed,
  onRetry,
  emptyNotice,
}) => {
  const { t } = useTranslation()

  if (isLoaded) {
    return emptyNotice
  }

  if (hasFailed) {
    return (
      <ErrorState
        title={t('profile.view.steps.loadError')}
        onRetry={onRetry}
        testID={profileViewTestIds.stepsLoadError}
      />
    )
  }

  return (
    <View
      testID={profileViewTestIds.stepsLoading}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('profile.view.steps.loading')}
      aria-busy
    >
      <StepSkeleton />
    </View>
  )
}
