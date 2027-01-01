import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { MAX_TEXT_GROWTH_IN_BARS } from '../../constants/textGrowth'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getCardColors } from '../cards/cardColors'
import { Avatar } from '../common/Avatar'

interface ShareBarProps {
  avatarUrl?: string
  userName?: string
  onAvatarPress: () => void
  onAddStepPress: () => void
}

/** Extends the 40pt avatar and + button to 44pt touch areas. */
const ROUND_BUTTON_TOUCH_AREA = 2

export const ShareBar: React.FC<ShareBarProps> = ({
  avatarUrl,
  userName,
  onAvatarPress,
  onAddStepPress,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles, MAX_TEXT_GROWTH_IN_BARS)

  return (
    <View style={styles.bar} testID={testIds.feed.storyBar}>
      <Pressable
        onPress={() => onAvatarPress()}
        hitSlop={ROUND_BUTTON_TOUCH_AREA}
        accessibilityRole="button"
        accessibilityLabel={t('home.shareBar.openOwnProfile')}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Avatar size="large" src={avatarUrl} name={userName} />
      </Pressable>

      <Pressable
        onPress={() => onAddStepPress()}
        accessibilityRole="button"
        accessibilityLabel={t('home.shareBar.placeholder')}
        style={({ pressed }) => [styles.field, pressed && styles.pressed]}
      >
        <Text style={styles.placeholder} numberOfLines={1}>
          {t('home.shareBar.placeholder')}
        </Text>
      </Pressable>

      <Pressable
        testID={testIds.feed.addStepButton}
        onPress={() => onAddStepPress()}
        hitSlop={ROUND_BUTTON_TOUCH_AREA}
        accessibilityRole="button"
        accessibilityLabel={t('home.shareBar.addStep')}
        style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
      >
        <FontAwesome6 name="plus" size={16} color={theme.colors.onPrimary} solid />
      </Pressable>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.lg,
    },
    field: {
      flex: 1,
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.full,
      backgroundColor: getCardColors(theme).card,
    },
    placeholder: {
      ...theme.typography.body,
      fontSize: 16,
      lineHeight: 22,
      color: theme.colors.secondaryText,
    },
    addButton: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.primary,
    },
    pressed: {
      opacity: 0.7,
    },
  })
