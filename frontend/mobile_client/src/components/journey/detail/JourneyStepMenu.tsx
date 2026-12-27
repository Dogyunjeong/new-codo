import React from 'react'
import { useTranslation } from 'react-i18next'
import { journeyTestIds } from '../journeyTestIds'
import { OptionsSheet, SheetOption } from './OptionsSheet'

interface JourneyStepMenuProps {
  isVisible: boolean
  onClose: () => void
  isStepSaved: boolean
  onSavePress: () => void
  /** Leave out for a step of a private journey: nobody else could open the link. */
  onSharePress?: () => void
  /** Leave out for someone else's step. */
  onDeletePress?: () => void
}

/** The ⋮ menu of a step on its journey's page. A new option is one more entry in `options`. */
export const JourneyStepMenu: React.FC<JourneyStepMenuProps> = ({
  isVisible,
  onClose,
  isStepSaved,
  onSavePress,
  onSharePress,
  onDeletePress,
}) => {
  const { t } = useTranslation()

  const saveOption: SheetOption = {
    label: isStepSaved
      ? t('journey.detail.stepMenu.removeFromSaved')
      : t('journey.detail.stepMenu.save'),
    iconName: 'bookmark',
    onSelect: onSavePress,
    testID: journeyTestIds.detail.stepMenuSave,
  }
  const shareOptions: SheetOption[] = onSharePress
    ? [
        {
          label: t('journey.detail.stepMenu.share'),
          iconName: 'share-nodes',
          onSelect: onSharePress,
          testID: journeyTestIds.detail.stepMenuShare,
        },
      ]
    : []
  const deleteOptions: SheetOption[] = onDeletePress
    ? [
        {
          label: t('journey.detail.stepMenu.delete'),
          iconName: 'trash',
          onSelect: onDeletePress,
          isDestructive: true,
          testID: journeyTestIds.detail.stepMenuDelete,
        },
      ]
    : []
  const options = [saveOption, ...shareOptions, ...deleteOptions]

  return (
    <OptionsSheet
      isVisible={isVisible}
      title={t('journey.detail.stepMenu.title')}
      options={options}
      onClose={onClose}
    />
  )
}
