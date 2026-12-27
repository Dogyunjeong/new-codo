import { UserSummary } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { CardPressable } from '../../cards/CardPressable'
import { Avatar } from '../../common'
import { FollowButton } from './FollowButton'
import { followTestIds } from './followTestIds'

interface FollowPersonRowProps {
  person: UserSummary
  /** The signed-in user's own row has no follow button. */
  isOwnRow: boolean
  isFollowing: boolean
  onPress: () => void
}

/** useFollowLists hears every follow change itself, also for rows that are scrolled away. */
const leaveToFollowLists = () => {}

export const FollowPersonRow: React.FC<FollowPersonRowProps> = ({
  person,
  isOwnRow,
  isFollowing,
  onPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { userId, displayName, username, avatarUrl } = person

  return (
    <View style={styles.row}>
      <CardPressable
        testID={followTestIds.personLink(userId)}
        onPress={onPress}
        accessibilityLabel={t('profile.follow.list.personLabel', { name: displayName, username })}
        accessibilityHint={t('common.cards.openAuthorHint')}
        style={styles.person}
      >
        <Avatar src={avatarUrl} name={displayName} />
        <View style={styles.names}>
          <Text style={styles.displayName} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={styles.username} numberOfLines={1}>
            {t('profile.follow.list.username', { username })}
          </Text>
        </View>
      </CardPressable>
      {!isOwnRow && (
        <FollowButton
          person={person}
          isFollowing={isFollowing}
          onFollowingChange={leaveToFollowLists}
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      minHeight: 64,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
    },
    person: {
      flex: 1,
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    names: {
      flex: 1,
    },
    displayName: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    username: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
