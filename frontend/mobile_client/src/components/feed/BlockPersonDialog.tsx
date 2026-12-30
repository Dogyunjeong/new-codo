import type { AuthorDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useDialogConfirmation } from '../../hooks/feed/useDialogConfirmation'
import { useSafetyActions } from '../../hooks/feed/useSafetyActions'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { getFirstName, getPersonName } from '../people/personNames'
import { feedTestIds } from './feedTestIds'

interface BlockPersonDialogProps {
  person: AuthorDetails
  isVisible: boolean
  onClose: () => void
  onBlocked?: () => void
  /** For a screen that itself shows that the person is blocked */
  isSuccessToastHidden?: boolean
}

export const BlockPersonDialog: React.FC<BlockPersonDialogProps> = ({
  person,
  isVisible,
  onClose,
  onBlocked,
  isSuccessToastHidden,
}) => {
  const { t } = useTranslation()
  const { blockPerson } = useSafetyActions()
  const { isConfirming, confirm } = useDialogConfirmation({
    isDialogVisible: isVisible,
    runConfirmedAction: () => blockPerson(person, { isSuccessToastHidden }),
    closeDialog: onClose,
    onSucceeded: onBlocked,
  })

  return (
    <ConfirmDialog
      isVisible={isVisible}
      title={t('feed.blockPerson.title', { name: getPersonName(person) })}
      message={t('feed.blockPerson.message', { firstName: getFirstName(person) })}
      confirmLabel={t('feed.blockPerson.confirm')}
      isConfirming={isConfirming}
      onConfirm={confirm}
      onCancel={onClose}
      testID={feedTestIds.blockPersonDialog}
    />
  )
}
