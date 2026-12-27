import React from 'react'
import { useTranslation } from 'react-i18next'
import { journeyTestIds } from '../journeyTestIds'
import { OptionsSheet, SheetOption } from './OptionsSheet'

interface JourneyMenuProps {
  isVisible: boolean
  onClose: () => void
  onEditPress: () => void
  /** Leave out for a private journey: nobody else could open the link. */
  onSharePress?: () => void
  onDeletePress: () => void
}

/** The ⋮ menu of the viewer's own journey. */
export const JourneyMenu: React.FC<JourneyMenuProps> = ({
  isVisible,
  onClose,
  onEditPress,
  onSharePress,
  onDeletePress,
}) => {
  const { t } = useTranslation()

  const editOption: SheetOption = {
    label: t('journey.detail.menu.edit'),
    iconName: 'pen',
    onSelect: onEditPress,
    testID: journeyTestIds.detail.menuEdit,
  }
  const shareOptions: SheetOption[] = onSharePress
    ? [
        {
          label: t('journey.detail.menu.share'),
          iconName: 'share-nodes',
          onSelect: onSharePress,
          testID: journeyTestIds.detail.menuShare,
        },
      ]
    : []
  const deleteOption: SheetOption = {
    label: t('journey.detail.menu.delete'),
    iconName: 'trash',
    onSelect: onDeletePress,
    isDestructive: true,
    testID: journeyTestIds.detail.menuDelete,
  }

  return (
    <OptionsSheet
      isVisible={isVisible}
      title={t('journey.detail.menu.title')}
      options={[editOption, ...shareOptions, deleteOption]}
      onClose={onClose}
    />
  )
}
