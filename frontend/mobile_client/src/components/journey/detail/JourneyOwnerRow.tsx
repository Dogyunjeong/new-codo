import type { UserProfile } from '@base/shared-types'
import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Avatar } from '../../common/Avatar'
import { journeyTestIds } from '../journeyTestIds'

interface JourneyOwnerRowProps {
  owner: UserProfile
  onPress: () => void
  followButton?: ReactNode
}

export const JourneyOwnerRow: React.FC<JourneyOwnerRowProps> = ({
  owner,
  onPress,
  followButton,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.row}>
      <Pressable
        testID={journeyTestIds.detail.ownerRow}
        onPress={() => onPress()}
        accessibilityRole="button"
        accessibilityLabel={`${owner.displayName}, @${owner.username}`}
        accessibilityHint={t('common.cards.openAuthorHint')}
        style={({ pressed }) => [styles.owner, pressed && styles.pressed]}
      >
        <Avatar size="large" src={owner.avatarUrl} name={owner.displayName} />
        <View style={styles.names}>
          <Text numberOfLines={1} style={styles.displayName}>
            {owner.displayName}
          </Text>
          <Text numberOfLines={1} style={styles.username}>
            @{owner.username}
          </Text>
        </View>
      </Pressable>
      {followButton}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingRight: theme.spacing.lg,
    },
    owner: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 56,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    pressed: {
      opacity: 0.7,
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
