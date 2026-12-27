import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleProp, StyleSheet, ViewStyle } from 'react-native'
import { Theme } from '../../../constants/theme'
import { FollowPerson, useFollowButton } from '../../../hooks/profile/useFollowButton'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Button } from '../../common'
import { followTestIds } from './followTestIds'
import { UnfollowSheet } from './UnfollowSheet'

export interface FollowButtonProps {
  person: FollowPerson
  isFollowing: boolean
  /**
   * The parent owns the state and any counts. Runs only when the value really
   * changes: at once after a tap, with the old value when saving fails, and
   * when the same person's button on another open screen was tapped.
   */
  onFollowingChange: (isFollowing: boolean) => void
  style?: StyleProp<ViewStyle>
  testID?: string
}

/** Follows at once, but asks before unfollowing. Don't show it for the signed-in user. */
export const FollowButton: React.FC<FollowButtonProps> = ({
  person,
  isFollowing,
  onFollowingChange,
  style,
  testID = followTestIds.followButton(person.userId),
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const [isUnfollowSheetOpen, setIsUnfollowSheetOpen] = useState(false)
  const { follow, unfollow } = useFollowButton({ person, isFollowing, onFollowingChange })

  const closeUnfollowSheet = () => setIsUnfollowSheetOpen(false)

  const handleUnfollowConfirm = () => {
    closeUnfollowSheet()
    unfollow()
  }

  const handlePress = () => {
    if (isFollowing) {
      setIsUnfollowSheetOpen(true)
      return
    }

    follow()
  }

  // One Button for both states: a second one would lose the keyboard focus.
  return (
    <>
      <Button
        testID={testID}
        title={t(`profile.follow.button.${isFollowing ? 'following' : 'follow'}`)}
        accessibilityLabel={t(
          `profile.follow.button.${isFollowing ? 'followingLabel' : 'followLabel'}`,
          { name: person.displayName },
        )}
        variant={isFollowing ? 'outline' : 'primary'}
        size="small"
        onPress={handlePress}
        style={[styles.button, style]}
      />
      <UnfollowSheet
        person={person}
        isVisible={isUnfollowSheetOpen}
        onConfirm={handleUnfollowConfirm}
        onClose={closeUnfollowSheet}
      />
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // One width for both words, so the row does not move when they change.
    button: {
      minWidth: 88,
      paddingHorizontal: theme.spacing.sm,
    },
  })
