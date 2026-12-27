import type { UserSummary } from '@base/shared-types'
import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ConfirmDialogProps } from '../../components/common/ConfirmDialog'
import { useToast } from '../../components/common/Toast'
import type { PersonListItem } from '../../components/discover/discoverTypes'
import { ProfileService } from '../../services/ProfileService'
import { recordFollowChange, useFollowChanges } from './followChanges'

interface FollowToggle {
  /** The given people, with the follows changed since they were loaded */
  people: PersonListItem[]
  /** Follows at once. Unfollowing asks first, through `unfollowDialog`. */
  onFollowPress: (person: PersonListItem) => void
  /** Render `<ConfirmDialog {...unfollowDialog} />` once on the screen. */
  unfollowDialog: ConfirmDialogProps
}

interface FollowSave {
  userId: string
  isFollowed: boolean
  save: () => Promise<void>
  failureMessage: string
}

export const useFollowToggle = (loadedPeople: PersonListItem[]): FollowToggle => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const followChanges = useFollowChanges()
  // Kept after the dialog closes, so its title stays while it fades out.
  const [userToUnfollow, setUserToUnfollow] = useState<UserSummary>()
  const [isUnfollowDialogVisible, setIsUnfollowDialogVisible] = useState(false)
  const savingUserIds = useRef(new Set<string>())

  const people = useMemo(
    () =>
      loadedPeople.map((person) => {
        const followChange = followChanges[person.user.userId]

        if (!followChange || followChange.changedAt < person.followReadAt) {
          return person
        }

        return { ...person, isFollowedByMe: followChange.isFollowed }
      }),
    [followChanges, loadedPeople],
  )

  const saveFollow = async ({ userId, isFollowed, save, failureMessage }: FollowSave) => {
    savingUserIds.current.add(userId)
    recordFollowChange(userId, isFollowed)

    try {
      await save()
      // Recorded again, in case the people were read again just before the save.
      recordFollowChange(userId, isFollowed)
    } catch {
      recordFollowChange(userId, !isFollowed)
      showToast({ message: failureMessage, variant: 'error' })
    } finally {
      savingUserIds.current.delete(userId)
    }
  }

  const follow = ({ userId, displayName }: UserSummary) =>
    saveFollow({
      userId,
      isFollowed: true,
      save: () => ProfileService.getInstance().followUser(userId),
      failureMessage: t('discover.followFailed', { name: displayName }),
    })

  const unfollow = ({ userId, displayName }: UserSummary) =>
    saveFollow({
      userId,
      isFollowed: false,
      save: () => ProfileService.getInstance().unfollowUser(userId),
      failureMessage: t('discover.unfollowFailed', { name: displayName }),
    })

  const onFollowPress = ({ user, isFollowedByMe }: PersonListItem) => {
    // One save at a time per person, so a follow and an unfollow can't overtake each other.
    if (savingUserIds.current.has(user.userId)) {
      return
    }

    if (isFollowedByMe) {
      setUserToUnfollow(user)
      setIsUnfollowDialogVisible(true)
      return
    }

    void follow(user)
  }

  const handleUnfollowConfirm = () => {
    setIsUnfollowDialogVisible(false)

    if (userToUnfollow) {
      void unfollow(userToUnfollow)
    }
  }

  return {
    people,
    onFollowPress,
    unfollowDialog: {
      isVisible: isUnfollowDialogVisible,
      title: t('discover.unfollowDialog.title', { name: userToUnfollow?.displayName ?? '' }),
      message: t('discover.unfollowDialog.message'),
      confirmLabel: t('discover.unfollowDialog.confirm'),
      onConfirm: handleUnfollowConfirm,
      onCancel: () => setIsUnfollowDialogVisible(false),
    },
  }
}
