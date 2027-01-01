import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, Text } from 'react-native'
import type { Theme } from '../../../../constants/theme'
import { useTheme } from '../../../../hooks/useTheme'
import { useThemedStyles } from '../../../../hooks/useThemedStyles'
import { getCardColors } from '../../../cards/cardColors'
import { journeyStepsTestIds } from './journeyStepsTestIds'

interface JourneyFoldCardProps {
  foldedStepsCount: number
  isUnfolded: boolean
  onPress: () => void
}

/** "Show 7 More Steps" in place of the middle of a long journey. Opens and closes in place. */
export const JourneyFoldCard: React.FC<JourneyFoldCardProps> = ({
  foldedStepsCount,
  isUnfolded,
  onPress,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const labelKey = isUnfolded ? 'hide' : 'show'

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      accessibilityRole="button"
      accessibilityState={{ expanded: isUnfolded }}
      // react-native-web ignores accessibilityState; native ignores this one.
      aria-expanded={isUnfolded}
      testID={journeyStepsTestIds.fold}
    >
      <Text style={styles.label}>
        {t(`journey.steps.fold.${labelKey}`, { count: foldedStepsCount })}
      </Text>
      <FontAwesome6
        aria-hidden
        name={isUnfolded ? 'chevron-up' : 'chevron-down'}
        size={12}
        color={theme.colors.secondaryText}
        solid
      />
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      ...theme.shadows.sm,
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: getCardColors(theme).card,
    },
    cardPressed: {
      opacity: 0.7,
    },
    label: {
      ...theme.typography.body,
      fontWeight: '500',
      color: theme.colors.primaryText,
    },
  })
