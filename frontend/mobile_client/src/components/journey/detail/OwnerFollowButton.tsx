import type { UserProfile } from '@base/shared-types'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { testIds } from '../../../constants/testIds'
import { Button } from '../../common/Button'
import { UnfollowSheet } from '../../profile/follow/UnfollowSheet'
import { journeyTestIds } from '../journeyTestIds'

interface OwnerFollowButtonProps {
  person: UserProfile
  isFollowing: boolean
  /** Presses are ignored meanwhile, so a double tap on Follow doesn't ask to unfollow. */
  isSaving: boolean
  onFollowChange: (isFollowed: boolean) => void
}

/** Follows the journey's owner at once; asks before it unfollows. */
export const OwnerFollowButton: React.FC<OwnerFollowButtonProps> = ({
  person,
  isFollowing,
  isSaving,
  onFollowChange,
}) => {
  const { t } = useTranslation()
  const [isUnfollowSheetVisible, setIsUnfollowSheetVisible] = useState(false)

  const handlePress = () => {
    if (isSaving) {
      return
    }

    if (isFollowing) {
      setIsUnfollowSheetVisible(true)
      return
    }

    onFollowChange(true)
  }

  const handleUnfollow = () => {
    setIsUnfollowSheetVisible(false)
    onFollowChange(false)
  }

  return (
    <>
      <Button
        testID={journeyTestIds.detail.followButton}
        title={
          isFollowing ? t('journey.detail.follow.following') : t('journey.detail.follow.follow')
        }
        accessibilityLabel={
          isFollowing
            ? t('journey.detail.follow.followingLabel', { name: person.displayName })
            : t('journey.detail.follow.followLabel', { name: person.displayName })
        }
        variant={isFollowing ? 'outline' : 'primary'}
        size="small"
        onPress={handlePress}
      />
      <UnfollowSheet
        isVisible={isUnfollowSheetVisible}
        person={person}
        onConfirm={handleUnfollow}
        onClose={() => setIsUnfollowSheetVisible(false)}
        spaceBelowMessage="sm"
        testID={testIds.common.bottomSheet}
        confirmButtonTestID={testIds.common.confirmButton}
        cancelButtonTestID={testIds.common.cancelButton}
      />
    </>
  )
}
