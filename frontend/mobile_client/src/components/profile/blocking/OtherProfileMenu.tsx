import type { AuthorDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useStepMenuPanels } from '../../../hooks/feed/useStepMenuPanels'
import { BottomSheet } from '../../common/BottomSheet'
import { MenuRow } from '../../common/MenuRow'
import { SheetClosedObserver } from '../../common/SheetClosedObserver'
import { BlockPersonDialog } from '../../feed/BlockPersonDialog'
import { getPersonName } from '../../people/personNames'
import { blockingTestIds } from './blockingTestIds'

interface OtherProfileMenuProps {
  person: AuthorDetails
  isOpen: boolean
  onClose: () => void
  onBlocked: () => void
}

/** The menu of another person's profile, and the question it leads to. */
export const OtherProfileMenu: React.FC<OtherProfileMenuProps> = ({
  person,
  isOpen,
  onClose,
  onBlocked,
}) => {
  const { t } = useTranslation()
  const { panel, isPanelVisible, openAfterThisPanel, handlePanelGone } = useStepMenuPanels(isOpen)

  return (
    <>
      <BottomSheet
        isVisible={isPanelVisible && panel === 'menu'}
        onClose={onClose}
        title={t('profile.blocking.menu.title')}
        testID={blockingTestIds.menu}
      >
        <SheetClosedObserver onClosed={handlePanelGone} />
        <MenuRow
          iconName="ban"
          label={t('profile.blocking.menu.block', { name: getPersonName(person) })}
          onPress={() => openAfterThisPanel('block')}
          testID={blockingTestIds.menuBlockButton}
        />
        <MenuRow
          iconName="xmark"
          label={t('common.actions.cancel')}
          onPress={onClose}
          testID={blockingTestIds.menuCancelButton}
        />
      </BottomSheet>
      <BlockPersonDialog
        person={person}
        isVisible={isPanelVisible && panel === 'block'}
        onClose={onClose}
        onBlocked={onBlocked}
        isSuccessToastHidden
      />
    </>
  )
}
