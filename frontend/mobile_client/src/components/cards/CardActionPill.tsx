import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from './CardPressable'

interface CardActionPillProps {
  /** A FontAwesome6 icon name */
  iconName: string
  label: string
  onPress: () => void
  accessibilityLabel?: string
  accessibilityHint?: string
  testID?: string
}

/** A small pill inside a 44pt press area, at the end of a card's actions. */
export const CardActionPill: React.FC<CardActionPillProps> = ({
  iconName,
  label,
  onPress,
  accessibilityLabel = label,
  accessibilityHint,
  testID,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <CardPressable
      style={styles.pressArea}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      testID={testID}
    >
      <View style={styles.pill}>
        <FontAwesome6 name={iconName} size={14} color={theme.colors.primaryText} solid />
        <Text style={styles.label}>{label}</Text>
      </View>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    pressArea: {
      minHeight: 44,
      justifyContent: 'center',
    },
    pill: {
      minHeight: 24,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.surfaceMuted,
    },
    label: {
      ...theme.typography.caption,
      color: theme.colors.primaryText,
    },
  })
