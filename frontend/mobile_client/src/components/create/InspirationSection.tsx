import type { StepInspiration } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getCardColors } from '../cards/cardColors'
import { StepInspiredBy } from '../cards/StepInspiredBy'
import { IconButton } from '../common/IconButton'
import { createTestIds } from './createTestIds'
import { StepQuestion } from './StepQuestion'

interface InspirationSectionProps {
  inspiration: StepInspiration | null
  onAdd: () => void
  onRemove: () => void
  isDisabled: boolean
}

export const InspirationSection: React.FC<InspirationSectionProps> = ({
  inspiration,
  onAdd,
  onRemove,
  isDisabled,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  const renderContent = () => {
    if (inspiration) {
      return (
        <View testID={createTestIds.inspirationQuote} style={styles.quote}>
          <View style={styles.quotedStep}>
            <StepInspiredBy inspiredBy={inspiration} />
          </View>
          <IconButton
            testID={createTestIds.removeInspirationButton}
            iconName="xmark"
            accessibilityLabel={t('create.inspiration.remove')}
            disabled={isDisabled}
            onPress={onRemove}
          />
        </View>
      )
    }

    return (
      <Pressable
        testID={createTestIds.addInspirationButton}
        onPress={() => onAdd()}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={t('create.inspiration.add')}
        aria-disabled={isDisabled}
        style={({ pressed }) => [
          styles.row,
          pressed && styles.pressed,
          isDisabled && styles.disabled,
        ]}
      >
        <FontAwesome6 name="plus" size={16} color={theme.colors.primaryText} solid />
        <Text style={styles.rowText}>{t('create.inspiration.add')}</Text>
      </Pressable>
    )
  }

  return (
    <StepQuestion question={t('create.inspiration.question')}>{renderContent()}</StepQuestion>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 44,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
    },
    rowText: {
      ...theme.typography.body,
      flex: 1,
      color: theme.colors.secondaryText,
    },
    pressed: {
      opacity: 0.7,
    },
    disabled: {
      opacity: 0.5,
    },
    // The same background as the quote, so the remove button looks part of it.
    quote: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: theme.borderRadius.sm,
      backgroundColor: getCardColors(theme).inset,
    },
    quotedStep: {
      flex: 1,
      minWidth: 0,
    },
  })
