import type { StepDetails, StepInspiration } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { toStepInspiration } from '../../hooks/create/toStepInspiration'
import { BottomSheet } from '../common/BottomSheet'
import { createTestIds } from './createTestIds'
import { InspirationPicker } from './InspirationPicker'

interface InspirationPickerSheetProps {
  isVisible: boolean
  onSelect: (inspiration: StepInspiration) => void
  /** Also called when a step is chosen. */
  onClose: () => void
}

export const InspirationPickerSheet: React.FC<InspirationPickerSheetProps> = ({
  isVisible,
  onSelect,
  onClose,
}) => {
  const { t } = useTranslation()

  const handleSelect = (step: StepDetails) => {
    onSelect(toStepInspiration(step))
    onClose()
  }

  return (
    <BottomSheet
      testID={createTestIds.inspirationSheet}
      isVisible={isVisible}
      title={t('create.inspiration.sheetTitle')}
      onClose={onClose}
    >
      <InspirationPicker onSelect={handleSelect} />
    </BottomSheet>
  )
}
