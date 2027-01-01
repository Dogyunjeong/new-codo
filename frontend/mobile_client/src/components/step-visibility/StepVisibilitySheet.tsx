import React from 'react'
import { useTranslation } from 'react-i18next'
import { BottomSheet } from '../common/BottomSheet'
import { SheetClosedObserver } from '../common/SheetClosedObserver'
import { StepVisibilityOptions } from './StepVisibilityOptions'
import { stepVisibilityTestIds } from './stepVisibilityTestIds'

interface StepVisibilitySheetProps {
  isVisible: boolean
  isPrivate: boolean
  /** Only called when the other option is chosen, so it can save right away */
  onChangeIsPrivate: (isPrivate: boolean) => void
  /** Also called when an option is chosen */
  onClose: () => void
  /** The sheet has really left the screen, so another modal can open */
  onGone?: () => void
}

/** Only for a step in a public journey: in a private one there is nothing to choose. */
export const StepVisibilitySheet: React.FC<StepVisibilitySheetProps> = ({
  isVisible,
  isPrivate,
  onChangeIsPrivate,
  onClose,
  onGone,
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
      {onGone && <SheetClosedObserver onClosed={onGone} />}
      <StepVisibilityOptions isPrivate={isPrivate} onChoose={handleChoose} />
    </BottomSheet>
  )
}
