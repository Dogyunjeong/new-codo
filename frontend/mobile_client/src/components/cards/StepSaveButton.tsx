import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { CardIconButton } from './CardIconButton'

interface StepSaveButtonProps {
  step: StepDetails
  onPress: (step: StepDetails) => void
  testID: string
}

export const StepSaveButton: React.FC<StepSaveButtonProps> = ({ step, onPress, testID }) => {
  const { t } = useTranslation()

  return (
    <CardIconButton
      iconName="bookmark"
      isIconFilled={step.isSavedByMe}
      onPress={() => onPress(step)}
      accessibilityLabel={t('common.cards.save')}
      isSelected={step.isSavedByMe}
      testID={testID}
    />
  )
}
