import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getStepKindIcon, getStepKindLabelKey, StepKind } from './stepKinds'

interface StepKindBadgesProps {
  stepKinds: StepKind[]
}

export const StepKindBadges: React.FC<StepKindBadgesProps> = ({ stepKinds }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  if (stepKinds.length === 0) {
    return null
  }

  return (
    <View style={styles.badges}>
      {stepKinds.map((stepKind) => (
        <View key={stepKind} style={styles.badge}>
          <FontAwesome6 name={getStepKindIcon(stepKind)} size={12} color={theme.colors.secondaryText} solid />
          <Text style={styles.label}>{t(getStepKindLabelKey(stepKind))}</Text>
        </View>
      ))}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    badges: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
    },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    label: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
