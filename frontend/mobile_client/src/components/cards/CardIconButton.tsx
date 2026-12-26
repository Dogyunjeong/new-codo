import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { StyleProp, StyleSheet, ViewStyle } from 'react-native'
import { useTheme } from '../../hooks/useTheme'
import { CardPressable } from './CardPressable'

interface CardIconButtonProps {
  iconName: 'ellipsis-vertical' | 'bookmark' | 'share-nodes'
  isIconFilled?: boolean
  onPress: () => void
  accessibilityLabel: string
  isSelected?: boolean
  testID: string
  style?: StyleProp<ViewStyle>
}

export const CardIconButton: React.FC<CardIconButtonProps> = ({
  iconName,
  isIconFilled = true,
  onPress,
  accessibilityLabel,
  isSelected,
  testID,
  style,
}) => {
  const theme = useTheme()

  return (
    <CardPressable
      style={[styles.button, style]}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      isSelected={isSelected}
      testID={testID}
    >
      <FontAwesome6 name={iconName} size={16} color={theme.colors.secondaryText} solid={isIconFilled} />
    </CardPressable>
  )
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
