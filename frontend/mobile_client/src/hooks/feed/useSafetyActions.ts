import type { AuthorDetails, REPORT_REASONS } from '@base/shared-types'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { getPersonName } from '../../components/feed/personNames'
import { useToast } from '../../components/common/Toast'
import { SafetyService } from '../../services/SafetyService'
import { publishStepChange } from './stepChanges'

export type ReportReason = (typeof REPORT_REASONS)[number]

interface BlockPersonOptions {
  isSuccessToastHidden?: boolean
}

/** Both actions tell the person when they fail, and resolve to whether they worked. */
export const useSafetyActions = () => {
  const { t } = useTranslation()
  const { showToast } = useToast()

  const reportStep = useCallback(
    async (stepId: string, reason: ReportReason): Promise<boolean> => {
      try {
        await SafetyService.getInstance().reportStep(stepId, reason)
        return true
      } catch {
        showToast({ message: t('feed.toasts.reportFailed'), variant: 'error' })
        return false
      }
    },
    [showToast, t],
  )

  const blockPerson = useCallback(
    async (
      person: AuthorDetails,
      { isSuccessToastHidden = false }: BlockPersonOptions = {},
    ): Promise<boolean> => {
      const { userId, username } = person
      const name = getPersonName(person)

      try {
        await SafetyService.getInstance().blockUser(userId)
      } catch {
        showToast({ message: t('feed.toasts.blockFailed', { name }), variant: 'error' })
        return false
      }

      publishStepChange({ type: 'authorBlocked', userId, username })

      if (!isSuccessToastHidden) {
        showToast({ message: t('feed.toasts.blocked', { name }), variant: 'success' })
      }

      return true
    },
    [showToast, t],
  )

  return { reportStep, blockPerson }
}
