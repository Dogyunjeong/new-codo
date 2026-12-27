import type { AuthorDetails } from '@base/shared-types'
import React, { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSafetyActions } from '../../hooks/feed/useSafetyActions'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { feedTestIds } from './feedTestIds'
import { getFirstName, getPersonName } from './personNames'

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
  const isBlockingRef = useRef(false)
  const [isBlocking, setIsBlocking] = useState(false)

  const handleConfirm = async () => {
    // A second press can come before the button is disabled, or while the dialog fades out.
    if (!isVisible || isBlockingRef.current) {
      return
    }

    isBlockingRef.current = true
    setIsBlocking(true)
    const isBlocked = await blockPerson(person, { isSuccessToastHidden })
    isBlockingRef.current = false
    setIsBlocking(false)
    // Also after a failure: the toast that explains it would be behind the dialog.
    onClose()

    if (isBlocked) {
      onBlocked?.()
    }
  }

  return (
    <ConfirmDialog
      isVisible={isVisible}
      title={t('feed.blockPerson.title', { name: getPersonName(person) })}
      message={t('feed.blockPerson.message', { firstName: getFirstName(person) })}
      confirmLabel={t('feed.blockPerson.confirm')}
      isConfirming={isBlocking}
      onConfirm={handleConfirm}
      onCancel={onClose}
      testID={feedTestIds.blockPersonDialog}
    />
  )
}
