import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../components/common/Toast'
import { ProfileService } from '../../../services/ProfileService'
import { useOptimisticFlags } from './useOptimisticFlags'

interface JourneyOwner {
  userId: string
  username: string
}

const saveFollowed = (userId: string, isFollowed: boolean): Promise<void> => {
  if (isFollowed) {
    return ProfileService.getInstance().followUser(userId)
  }

  return ProfileService.getInstance().unfollowUser(userId)
}

/** Follows that show at once and go back with a toast when they can't be saved. */
export const useOwnerFollow = () => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const {
    getFlag: getFollowedFlag,
    isFlagSaving: isFollowSaving,
    changeFlag: changeFollowedFlag,
    trackReload: trackFollowReload,
  } = useOptimisticFlags(saveFollowed)

  const setOwnerFollowed = useCallback(
    async ({ userId, username }: JourneyOwner, isFollowed: boolean) => {
      const failedValue = await changeFollowedFlag(userId, isFollowed)

      if (failedValue === undefined) {
        return
      }

      showToast({
        variant: 'error',
        message: failedValue
          ? t('journey.detail.follow.followError', { username })
          : t('journey.detail.follow.unfollowError', { username }),
      })
    },
    [changeFollowedFlag, showToast, t],
  )

  return { getFollowedFlag, isFollowSaving, setOwnerFollowed, trackFollowReload }
}
