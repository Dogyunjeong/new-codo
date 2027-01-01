import React from 'react'
import { useTranslation } from 'react-i18next'
import { CardActionPill } from './CardActionPill'

interface StepRelateButtonProps {
  onPress: () => void
  testID: string
}

export const StepRelateButton: React.FC<StepRelateButtonProps> = ({ onPress, testID }) => {
  const { t } = useTranslation()

  return (
    <CardActionPill
      iconName="link"
      label={t('common.cards.relate')}
      onPress={onPress}
      accessibilityHint={t('common.cards.relateHint')}
      testID={testID}
    />
  )
}
