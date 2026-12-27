import type { AuthorDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useStepMenuPanels } from '../../../hooks/feed/useStepMenuPanels'
import { BottomSheet } from '../../common'
import { BlockPersonDialog } from '../../feed/BlockPersonDialog'
import { ModalGoneSignal } from '../../feed/ModalGoneSignal'
import { getPersonName } from '../../feed/personNames'
import { StepMenuRow } from '../../feed/StepMenuRow'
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
        <ModalGoneSignal onModalGone={handlePanelGone} />
        <StepMenuRow
          iconName="ban"
          label={t('profile.blocking.menu.block', { name: getPersonName(person) })}
          onPress={() => openAfterThisPanel('block')}
          testID={blockingTestIds.menuBlockButton}
        />
        <StepMenuRow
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
