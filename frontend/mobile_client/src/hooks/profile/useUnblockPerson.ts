import type { AuthorDetails } from '@base/shared-types'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { getPersonName } from '../../components/people/personNames'
import { SafetyService } from '../../services/SafetyService'
import { publishPersonUnblocked } from './unblockChanges'

/** Tells the person when it fails, and resolves to whether it worked. */
export const useUnblockPerson = () => {
  const { t } = useTranslation()
  const { showToast } = useToast()

  return useCallback(
    async (person: AuthorDetails): Promise<boolean> => {
      try {
        await SafetyService.getInstance().unblockUser(person.userId)
      } catch {
        showToast({
          message: t('profile.blocking.toasts.unblockFailed', { name: getPersonName(person) }),
          variant: 'error',
        })
        return false
      }

      publishPersonUnblocked(person.userId)
      return true
    },
    [showToast, t],
  )
}
