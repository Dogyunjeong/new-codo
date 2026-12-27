import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { ReportReason } from '../../hooks/feed/useSafetyActions'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { feedTestIds } from './feedTestIds'

interface ReportReasonRowProps {
  reason: ReportReason
  isChosen: boolean
  onPress: (reason: ReportReason) => void
}

export const ReportReasonRow: React.FC<ReportReasonRowProps> = ({ reason, isChosen, onPress }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const label = t(`feed.reportStep.reasons.${reason}`)

  return (
    <Pressable
      testID={feedTestIds.reportStep.reason(reason)}
      onPress={() => onPress(reason)}
      accessibilityRole="radio"
      accessibilityLabel={label}
      aria-checked={isChosen}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text style={styles.label}>{label}</Text>
      <View style={styles.mark}>
        {isChosen && (
          <FontAwesome6 name="check" size={16} color={theme.colors.primaryText} solid />
        )}
      </View>
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      minHeight: 56,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    pressed: {
      backgroundColor: theme.colors.surfaceMuted,
    },
    label: {
      ...theme.typography.body,
      flex: 1,
      fontSize: 16,
      lineHeight: 24,
      color: theme.colors.primaryText,
    },
    // Always there, so choosing a reason doesn't move the text.
    mark: {
      width: 16,
      alignItems: 'center',
    },
  })
