import React, { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { testIds } from '../../../constants/testIds'
import { BottomSheet } from '../../common/BottomSheet'
import { OptionsSheetRow } from './OptionsSheetRow'
import { SheetClosedObserver } from './SheetClosedObserver'

export interface SheetOption {
  label: string
  /** A FontAwesome6 icon name */
  iconName: string
  onSelect: () => void
  isDestructive?: boolean
  testID: string
}

interface OptionsSheetProps {
  isVisible: boolean
  title: string
  options: SheetOption[]
  onClose: () => void
}

/**
 * A ⋮ menu. The chosen option runs only once the sheet is gone: iOS shows one
 * modal at a time, so a dialog, share sheet or modal screen opened by the option
 * would otherwise not appear.
 */
export const OptionsSheet: React.FC<OptionsSheetProps> = ({
  isVisible,
  title,
  options,
  onClose,
}) => {
  const { t } = useTranslation()
  const chosenOptionRef = useRef<SheetOption>(undefined)

  const handleOptionPress = (option: SheetOption) => {
    // The sheet takes a moment to fade out; the first choice counts.
    if (chosenOptionRef.current) {
      return
    }

    chosenOptionRef.current = option
    onClose()
  }

  const handleClosed = () => {
    const chosenOption = chosenOptionRef.current
    chosenOptionRef.current = undefined
    chosenOption?.onSelect()
  }

  return (
    <BottomSheet isVisible={isVisible} title={title} onClose={onClose}>
      <SheetClosedObserver onClosed={handleClosed} />
      {options.map((option) => (
        <OptionsSheetRow
          key={option.testID}
          label={option.label}
          iconName={option.iconName}
          isDestructive={option.isDestructive}
          onPress={() => handleOptionPress(option)}
          testID={option.testID}
        />
      ))}
      <OptionsSheetRow
        label={t('common.actions.cancel')}
        iconName="xmark"
        onPress={onClose}
        testID={testIds.common.cancelButton}
      />
    </BottomSheet>
  )
}
