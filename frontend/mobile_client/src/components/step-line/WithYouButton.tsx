import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleProp, StyleSheet, Text, ViewStyle } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { getShortName } from './peopleNames'

interface WithYouButtonProps {
  authorName: string
  isPressed: boolean
  onPress: () => void
  style?: StyleProp<ViewStyle>
  testID?: string
}

/** Between the heart and the edge of the press area */
export const WITH_YOU_BUTTON_SIDE_SPACE = 8

/** The one quick reply to a step, which fits a hard day as well as a good one. */
export const WithYouButton: React.FC<WithYouButtonProps> = ({
  authorName,
  isPressed,
  onPress,
  style,
  testID,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const name = getShortName(authorName)

  return (
    <CardPressable
      style={[styles.button, style]}
      onPress={onPress}
      accessibilityLabel={
        name
          ? t('common.stepLine.withYou.buttonLabel', { name })
          : t('common.stepLine.withYou.buttonLabelWithoutName')
      }
      isSelected={isPressed}
      testID={testID}
    >
      <FontAwesome6 name="heart" size={18} color={theme.colors.primaryText} solid={isPressed} />
      <Text style={styles.text}>{t('common.stepLine.withYou.button')}</Text>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: WITH_YOU_BUTTON_SIDE_SPACE,
    },
    text: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
  })
