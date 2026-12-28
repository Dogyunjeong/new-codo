import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface PrivateStepMarkProps {
  /** Shows the lock without its words. Screen readers still hear them. */
  isIconOnly?: boolean
}

/** Tells the author that nobody else can see the step. */
export const PrivateStepMark: React.FC<PrivateStepMarkProps> = ({ isIconOnly = false }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <View
      accessible={isIconOnly}
      accessibilityRole={isIconOnly ? 'image' : undefined}
      accessibilityLabel={isIconOnly ? t('stepVisibility.onlyYouMarkLabel') : undefined}
      style={styles.mark}
    >
      <FontAwesome6 name="lock" size={10} color={theme.colors.secondaryText} solid />
      {!isIconOnly && <Text style={styles.label}>{t('stepVisibility.onlyYouMark')}</Text>}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    mark: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    label: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
