import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Linking } from 'react-native'
import { useToast } from '../../components/common/Toast'
import { toWebAddress } from './webAddress'

/** Opens the link that somebody added to a step. */
export const useOpenStepLink = () => {
  const { t } = useTranslation()
  const { showToast } = useToast()

  return useCallback(
    async (url: string): Promise<void> => {
      const showOpenFailed = () =>
        showToast({ message: t('feed.toasts.openLinkFailed'), variant: 'error' })
      const webAddress = toWebAddress(url)

      if (!webAddress) {
        showOpenFailed()
        return
      }

      try {
        await Linking.openURL(webAddress)
      } catch {
        showOpenFailed()
      }
    },
    [showToast, t],
  )
}
