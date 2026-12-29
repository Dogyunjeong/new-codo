import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from './CardPressable'

interface StepRelateButtonProps {
  stepId: string
  onPress: () => void
}

/** A small pill inside a 44pt press area. */
export const StepRelateButton: React.FC<StepRelateButtonProps> = ({ stepId, onPress }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <CardPressable
      style={styles.pressArea}
      onPress={onPress}
      accessibilityLabel={t('common.cards.relate')}
      accessibilityHint={t('common.cards.relateHint')}
      testID={testIds.feed.relateButton(stepId)}
    >
      <View style={styles.pill}>
        <FontAwesome6 name="link" size={14} color={theme.colors.primaryText} solid />
        <Text style={styles.label}>{t('common.cards.relate')}</Text>
      </View>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    pressArea: {
      height: 44,
      justifyContent: 'center',
    },
    pill: {
      height: 24,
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
