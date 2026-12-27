import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { useDangerTextColor } from '../profileColors'

interface StepMenuItemProps {
  iconName: 'bookmark' | 'share-nodes' | 'trash-can'
  isIconFilled?: boolean
  label: string
  isDestructive?: boolean
  onPress: () => void
  testID: string
}

export const StepMenuItem: React.FC<StepMenuItemProps> = ({
  iconName,
  isIconFilled = true,
  label,
  isDestructive = false,
  onPress,
  testID,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const dangerTextColor = useDangerTextColor()
  const color = isDestructive ? dangerTextColor : theme.colors.primaryText

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <FontAwesome6
        name={iconName}
        size={16}
        color={color}
        solid={isIconFilled}
        style={styles.icon}
      />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    item: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
    },
    pressed: {
      opacity: 0.7,
    },
    // Icons differ in width; a fixed one lines the labels up.
    icon: {
      width: 20,
      textAlign: 'center',
    },
    label: {
      ...theme.typography.body,
    },
  })
