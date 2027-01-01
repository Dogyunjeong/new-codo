import { Dispatch, SetStateAction, useState } from 'react'
import { deleteAccountForGood } from '../../../services/auth/accountDeletion'
import { AccountDeletionError } from '../../../services/auth/AccountDeletionError'
import type { ConfirmedIdentity } from '../../../services/auth/identityConfirmation'
import { withFailedDeletion, withoutSessionOf } from '../../../services/auth/sessionStatus'
import type { Session } from '../../../services/auth/types'
import { clearAccountFromDevice } from '../../profile/clearAccountFromDevice'

export const useAccountDeletion = (setSession: Dispatch<SetStateAction<Session | null>>) => {
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)

  const deleteAccount = async (confirmedIdentity: ConfirmedIdentity) => {
    // Not the session's: another tab may have switched the account since the person confirmed.
    const { userId } = confirmedIdentity
    setIsDeletingAccount(true)

    try {
      const deletedAccount = await deleteAccountForGood(confirmedIdentity)
      setSession((currentSession) => withoutSessionOf(currentSession, userId))
      await clearAccountFromDevice(userId)

      return deletedAccount
    } catch (error) {
      if (error instanceof AccountDeletionError) {
        setSession((currentSession) => withFailedDeletion(currentSession, userId, error.failedStep))
      }

      throw error
    } finally {
      setIsDeletingAccount(false)
    }
  }

  return { isDeletingAccount, deleteAccount }
}
