import React from 'react'
import { useTranslation } from 'react-i18next'
import { Platform, StyleSheet, Switch, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createTestIds } from './createTestIds'
import { getMilestoneSwitchSize } from './milestoneSwitchSize'

interface MilestoneSwitchProps {
  isMilestone: boolean
  onChangeMilestone: (isMilestone: boolean) => void
  isDisabled: boolean
}

const switchSize = getMilestoneSwitchSize({ os: Platform.OS, version: Platform.Version })

/** The page background is white in light mode, but would hide the thumb in dark mode. */
const getSwitchedOffThumbColor = (theme: Theme) => {
  if (theme.colorScheme === 'dark') {
    return theme.colors.secondaryText
  }

  return theme.colors.background
}

export const MilestoneSwitch: React.FC<MilestoneSwitchProps> = ({
  isMilestone,
  onChangeMilestone,
  isDisabled,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  // Only react-native-web knows this one; without it the thumb turns teal there.
  const browserColors = { activeThumbColor: theme.colors.onPrimary }

  return (
    <View style={[styles.row, isDisabled && styles.disabled]}>
      {/* The switch itself reads these texts aloud. */}
      <View aria-hidden style={styles.texts}>
        <Text style={styles.title}>{t('create.milestone.title')}</Text>
        <Text style={styles.hint}>{t('create.milestone.hint')}</Text>
      </View>
      <Switch
        testID={createTestIds.milestoneSwitch}
        value={isMilestone}
        onValueChange={onChangeMilestone}
        disabled={isDisabled}
        accessibilityLabel={t('create.milestone.title')}
        accessibilityHint={t('create.milestone.hint')}
        trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
        thumbColor={isMilestone ? theme.colors.onPrimary : getSwitchedOffThumbColor(theme)}
        ios_backgroundColor={theme.colors.border}
        style={switchSize}
        {...browserColors}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 60,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
    },
    disabled: {
      opacity: 0.5,
    },
    texts: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    hint: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
