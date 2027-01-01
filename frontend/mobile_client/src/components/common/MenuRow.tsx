import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SheetRow } from './SheetRow'

interface MenuRowProps {
  /** A FontAwesome6 icon name */
  iconName: string
  isIconFilled?: boolean
  label: string
  isDestructive?: boolean
  onPress: () => void
  testID: string
}

/** One thing to do in a ⋮ menu. */
export const MenuRow: React.FC<MenuRowProps> = ({
  iconName,
  isIconFilled = true,
  label,
  isDestructive = false,
  onPress,
  testID,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const color = isDestructive ? theme.colors.danger : theme.colors.primaryText

  return (
    <SheetRow
      pressedLook="highlighted"
      testID={testID}
      onPress={() => onPress()}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={styles.icon}>
        <FontAwesome6 name={iconName} size={18} color={color} solid={isIconFilled} />
      </View>
      <Text style={[styles.label, { color }]}>{label}</Text>
    </SheetRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    icon: {
      width: 24,
      alignItems: 'center',
    },
    label: {
      ...theme.typography.body,
      flex: 1,
      fontSize: 16,
      lineHeight: 24,
    },
  })
