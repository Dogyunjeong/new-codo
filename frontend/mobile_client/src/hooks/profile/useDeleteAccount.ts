import { usePreventRemove } from '@react-navigation/native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { useAuth } from '../../contexts/AuthContext'
import { AccountDeletionError } from '../../services/auth/AccountDeletionError'
import type { ConfirmedIdentity } from '../../services/auth/identityConfirmation'
import {
  DeleteAccountMessageKey,
  getAccountChangedMessageKey,
  getUnfinishedMessageKey,
} from './deleteAccountMessages'
import { useAccountDeletedNotice } from './useAccountDeletedNotice'

/**
 * Asks one last time after the person has confirmed who they are, then deletes
 * the account. After a success the root navigator shows the login screen.
 */
export const useDeleteAccount = () => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { deleteAccount } = useAuth()
  const showAccountDeleted = useAccountDeletedNotice()
  const [confirmedIdentity, setConfirmedIdentity] = useState<ConfirmedIdentity>()
  const [isDeleting, setIsDeleting] = useState(false)
  const [messageKey, setMessageKey] = useState<DeleteAccountMessageKey>()

  // The dialog covers the screen, but the browser's back button would still leave it.
  usePreventRemove(isDeleting, () => undefined)

  const keepAccount = () => setConfirmedIdentity(undefined)

  const showDeletionError = (error: unknown) => {
    if (!(error instanceof AccountDeletionError)) {
      setMessageKey('profile.deleteAccount.messages.contentLeft')
      return
    }

    const accountChangedMessageKey = getAccountChangedMessageKey(error)

    if (accountChangedMessageKey) {
      showToast({ message: t(accountChangedMessageKey), variant: 'error' })
      return
    }

    setMessageKey(getUnfinishedMessageKey(error))
  }

  const deleteForGood = async () => {
    if (!confirmedIdentity || isDeleting) {
      return
    }

    setIsDeleting(true)

    try {
      showAccountDeleted(await deleteAccount(confirmedIdentity))
    } catch (error) {
      showDeletionError(error)
    } finally {
      setConfirmedIdentity(undefined)
      setIsDeleting(false)
    }
  }

  return {
    messageKey,
    setMessageKey,
    isAskingToDelete: confirmedIdentity !== undefined,
    askToDelete: setConfirmedIdentity,
    keepAccount,
    isDeleting,
    deleteForGood,
  }
}
