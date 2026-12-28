import React from 'react'
import { useTranslation } from 'react-i18next'
import { BottomSheet } from '../common/BottomSheet'
import { StepVisibilityOptions } from './StepVisibilityOptions'
import { stepVisibilityTestIds } from './stepVisibilityTestIds'

interface StepVisibilitySheetProps {
  isVisible: boolean
  isPrivate: boolean
  /** Only called when the other option is chosen, so it can save right away */
  onChangeIsPrivate: (isPrivate: boolean) => void
  /** Also called when an option is chosen */
  onClose: () => void
}

/** Only for a step in a public journey: in a private one there is nothing to choose. */
export const StepVisibilitySheet: React.FC<StepVisibilitySheetProps> = ({
  isVisible,
  isPrivate,
  onChangeIsPrivate,
  onClose,
}) => {
  const { t } = useTranslation()

  const handleChoose = (isChosenPrivate: boolean) => {
    if (isChosenPrivate !== isPrivate) {
      onChangeIsPrivate(isChosenPrivate)
    }

    onClose()
  }

  return (
    <BottomSheet
      testID={stepVisibilityTestIds.sheet}
      isVisible={isVisible}
      title={t('stepVisibility.question')}
      onClose={onClose}
    >
      <StepVisibilityOptions isPrivate={isPrivate} onChoose={handleChoose} />
    </BottomSheet>
  )
}
