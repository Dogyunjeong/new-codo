import type { JourneySummary, StepDetails } from '@base/shared-types'
import { useCallback, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../components/common/Toast'
import { SharedLink, shareLink } from '../../sharing/shareLink'

/** Shares a public journey or one of its steps. */
export const useJourneySharing = (journey: JourneySummary) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  // Browsers refuse a second share while the first one is open.
  const isSharingRef = useRef(false)

  const share = useCallback(
    async (link: SharedLink) => {
      if (isSharingRef.current) {
        return
      }

      isSharingRef.current = true

      try {
        const shareOutcome = await shareLink(link)

        if (shareOutcome === 'copied') {
          showToast({ variant: 'success', message: t('journey.detail.share.linkCopied') })
        }
      } catch {
        showToast({ variant: 'error', message: t('journey.detail.share.error') })
      } finally {
        isSharingRef.current = false
      }
    },
    [showToast, t],
  )

  const shareJourney = useCallback(
    () =>
      share({
        message: t('journey.detail.share.journeyMessage', {
          title: journey.title,
          appName: t('common.appName'),
        }),
        path: `journey/${journey.id}`,
      }),
    [journey.id, journey.title, share, t],
  )

  const shareStep = useCallback(
    (step: StepDetails) =>
      share({
        message: t('journey.detail.share.stepMessage', {
          title: journey.title,
          appName: t('common.appName'),
        }),
        path: `step/${step.id}`,
      }),
    [journey.title, share, t],
  )

  return { shareJourney, shareStep }
}
