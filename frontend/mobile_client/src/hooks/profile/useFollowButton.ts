import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { AccessibilityInfo } from 'react-native'
import { useToast } from '../../components/common/Toast'
import { useOnFollowChange } from './followChangeEvents'
import { saveFollowChange } from './saveFollowChange'

export interface FollowPerson {
  userId: string
  displayName: string
  username: string
}

interface UseFollowButtonOptions {
  person: FollowPerson
  isFollowing: boolean
  onFollowingChange: (isFollowing: boolean) => void
}

/** Saves follows of one person and keeps the button in step with their other buttons. */
export const useFollowButton = ({
  person,
  isFollowing,
  onFollowingChange,
}: UseFollowButtonOptions) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { userId, displayName, username } = person

  // Runs ahead of the prop until the parent has rendered, so a double tap does
  // not report the same value twice and move the parent's count by two.
  const reportedIsFollowingRef = useRef(isFollowing)

  useEffect(() => {
    reportedIsFollowingRef.current = isFollowing
  }, [isFollowing])

  useOnFollowChange((followChange) => {
    if (followChange.userId !== userId) {
      return
    }

    if (followChange.isFollowing === reportedIsFollowingRef.current) {
      return
    }

    reportedIsFollowingRef.current = followChange.isFollowing
    onFollowingChange(followChange.isFollowing)
  })

  const changeFollowing = async (newIsFollowing: boolean) => {
    AccessibilityInfo.announceForAccessibility(
      t(`profile.follow.announcement.${newIsFollowing ? 'followed' : 'unfollowed'}`, {
        name: displayName,
      }),
    )

    const refusedChange = await saveFollowChange({ userId, isFollowing: newIsFollowing })

    if (refusedChange) {
      showToast({
        message: t(`profile.follow.saveError.${refusedChange.isFollowing ? 'follow' : 'unfollow'}`, {
          username,
        }),
        variant: 'error',
      })
    }
  }

  return {
    follow: () => changeFollowing(true),
    unfollow: () => changeFollowing(false),
  }
}
