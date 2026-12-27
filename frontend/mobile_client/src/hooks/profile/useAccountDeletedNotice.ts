import { useTranslation } from 'react-i18next'
import { Alert, Platform } from 'react-native'
import { useToast } from '../../components/common/Toast'
import type { DeletedAccount } from '../../services/auth/accountDeletion'
import { waitForIosModalTransition } from '../create/waitForIosModalTransition'

/** Says on the login screen that the account is gone, and what is left to do at Apple. */
export const useAccountDeletedNotice = () => {
  const { t } = useTranslation()
  const { showToast } = useToast()

  const showAppleAccessLeftOnPhone = async () => {
    // The dialog of the deletion is still closing.
    await waitForIosModalTransition()
    Alert.alert(
      t('profile.deleteAccount.appleAccessLeft.title'),
      t('profile.deleteAccount.appleAccessLeft.message'),
      [{ text: t('common.actions.ok') }]
    )
  }

  const showAppleAccessLeftOnWeb = () =>
    showToast({ message: t('profile.deleteAccount.appleAccessLeft.message') })

  // An alert waits until it is read, but react-native-web has none.
  const showAppleAccessLeft = () => {
    if (Platform.OS === 'web') {
      showAppleAccessLeftOnWeb()
      return
    }

    showAppleAccessLeftOnPhone()
  }

  return ({ isAppleAccessLeft }: DeletedAccount) => {
    if (isAppleAccessLeft) {
      showAppleAccessLeft()
      return
    }

    showToast({ message: t('profile.deleteAccount.done'), variant: 'success' })
  }
}
