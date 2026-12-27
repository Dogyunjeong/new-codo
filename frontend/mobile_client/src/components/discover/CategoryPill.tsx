import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'

interface CategoryPillProps {
  label: string
  isSelected: boolean
  onPress: () => void
  testID: string
}

/** A toggle button. The common Pill can only be announced as a tab or a plain button. */
export const CategoryPill: React.FC<CategoryPillProps> = ({
  label,
  isSelected,
  onPress,
  testID,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <CardPressable
      testID={testID}
      onPress={onPress}
      accessibilityLabel={label}
      isSelected={isSelected}
      style={styles.touchArea}
    >
      <View style={[styles.pill, isSelected && styles.selectedPill]}>
        <Text style={[styles.label, isSelected && styles.selectedLabel]}>{label}</Text>
      </View>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    touchArea: {
      minWidth: 44,
      minHeight: 44,
      justifyContent: 'center',
    },
    pill: {
      minHeight: 30,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 15,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.background,
    },
    selectedPill: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primary,
    },
    label: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    selectedLabel: {
      color: theme.colors.onPrimary,
    },
  })
