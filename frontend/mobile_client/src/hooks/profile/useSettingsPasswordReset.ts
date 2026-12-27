import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { useAuth } from '../../contexts/AuthContext'

const PASSWORD_PROVIDER_ID = 'password'

/** Emails a link that sets a new password. Google and Apple accounts have no password here. */
export const useSettingsPasswordReset = () => {
  const { t } = useTranslation()
  const { user, getLinkedProviders, sendPasswordReset } = useAuth()
  const { showToast } = useToast()
  const [isSendingResetLink, setIsSendingResetLink] = useState(false)

  const email = user?.email
  const canResetPassword = Boolean(email) && getLinkedProviders().includes(PASSWORD_PROVIDER_ID)

  const sendResetLink = async () => {
    if (!email) {
      return
    }

    setIsSendingResetLink(true)

    try {
      await sendPasswordReset(email)
      showToast({ message: t('profile.settings.account.resetLinkSent', { email }), variant: 'success' })
    } catch {
      showToast({ message: t('profile.settings.account.resetLinkFailed'), variant: 'error' })
    } finally {
      setIsSendingResetLink(false)
    }
  }

  return { canResetPassword, isSendingResetLink, sendResetLink }
}
