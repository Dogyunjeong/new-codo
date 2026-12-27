import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { Pressable, Text, View } from 'react-native'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { createSettingsRowStyles } from './settingsRowStyles'

interface SettingsActionRowProps {
  label: string
  description?: string
  onPress: () => void
  /** Adds an arrow, for a row that opens another screen */
  opensScreen?: boolean
  /** Red, for something that can't be undone */
  isDestructive?: boolean
  /** Ignores presses while the row's action runs */
  isBusy?: boolean
  testID: string
}

export const SettingsActionRow: React.FC<SettingsActionRowProps> = ({
  label,
  description,
  onPress,
  opensScreen = false,
  isDestructive = false,
  isBusy = false,
  testID,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createSettingsRowStyles)

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={isBusy}
      accessibilityRole="button"
      aria-disabled={isBusy}
      aria-busy={isBusy}
      style={({ pressed }) => [
        styles.row,
        pressed && styles.pressed,
        isBusy && styles.disabled,
      ]}
    >
      <View style={styles.texts}>
        <Text style={[styles.label, isDestructive && styles.destructiveLabel]}>{label}</Text>
        {description && <Text style={styles.description}>{description}</Text>}
      </View>
      {opensScreen && (
        <FontAwesome6 name="chevron-right" size={12} color={theme.colors.secondaryText} solid />
      )}
    </Pressable>
  )
}
