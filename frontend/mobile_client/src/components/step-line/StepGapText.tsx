import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getStepGapText } from './stepGap'

interface StepGapTextProps {
  earlierDate?: Date | null
  laterDate?: Date | null
}

/** "9 days later", as quiet for a long gap as for a short one. */
export const StepGapText: React.FC<StepGapTextProps> = ({ earlierDate, laterDate }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const gapText = getStepGapText(earlierDate, laterDate, t)

  if (!gapText) {
    return null
  }

  return (
    <View style={styles.gap}>
      <Text style={styles.text}>{gapText}</Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    gap: {
      minHeight: 32,
      justifyContent: 'center',
    },
    text: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
