import type { StepDetails } from '@base/shared-types'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import {
  SHARE_SHEET_ALREADY_OPEN_ERROR,
  SHARE_SHEET_DISMISSED_ERROR,
} from '../sharing/browserShareSheet'
import { shareText } from '../sharing/shareText'

/** A double tap on Share must not show an error, so a sheet that is already open is fine too. */
const HARMLESS_BROWSER_ERRORS = [SHARE_SHEET_DISMISSED_ERROR, SHARE_SHEET_ALREADY_OPEN_ERROR]

/** A step can be photos only; its journey then says what it is about. */
const getTextToShare = ({ content, journey, linkUrl, author }: StepDetails, appName: string) =>
  [content || journey?.title, linkUrl, [author.displayName, appName].join(' • ')]
    .filter(Boolean)
    .join('\n\n')

/** Shares a step from Home or step detail. Resolves when the share sheet is closed. */
export const useShareFeedStep = () => {
  const { t } = useTranslation()
  const { showToast } = useToast()

  return useCallback(
    async (step: StepDetails): Promise<void> => {
      const textToShare = getTextToShare(step, t('common.appName'))

      try {
        const shareOutcome = await shareText(textToShare, {
          harmlessBrowserErrors: HARMLESS_BROWSER_ERRORS,
        })

        if (shareOutcome === 'copied') {
          showToast({ message: t('feed.toasts.shareCopied'), variant: 'success' })
        }
      } catch {
        showToast({ message: t('feed.toasts.shareFailed'), variant: 'error' })
      }
    },
    [showToast, t],
  )
}
