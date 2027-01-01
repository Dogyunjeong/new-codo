import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getStepSourceLabels } from './getStepSourceLabels'

interface StepSourceMarkProps {
  source: StepDetails['source']
}

/**
 * "from Woojoolearn", beside the time of a step that came from a partner app. Inside a part
 * with its own accessibility label, add `getStepSourceLabels` to that label.
 */
export const StepSourceMark: React.FC<StepSourceMarkProps> = ({ source }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return getStepSourceLabels(source, t).map((label) => (
    <Text key={label} style={styles.label}>
      {label}
    </Text>
  ))
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    label: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
