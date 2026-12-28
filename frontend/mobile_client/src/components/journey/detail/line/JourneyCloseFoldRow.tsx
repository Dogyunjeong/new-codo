import type { JourneyLineStep } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet } from 'react-native'
import { LineRow } from '../../../line'
import { FoldToggle } from './FoldToggle'
import { getFoldedStepsText } from './getFoldedStepsText'
import { journeyLineTestIds } from './journeyLineTestIds'

interface JourneyCloseFoldRowProps {
  foldedSteps: JourneyLineStep[]
  onPress: () => void
}

/** Stands where the fold was while its steps are open, and folds them again */
export const JourneyCloseFoldRow: React.FC<JourneyCloseFoldRowProps> = ({
  foldedSteps,
  onPress,
}) => {
  const { t } = useTranslation()
  const moreSteps = getFoldedStepsText(foldedSteps, t)

  return (
    <LineRow position="middle">
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        accessibilityRole="button"
        accessibilityLabel={t('journey.line.hideLabel', { moreSteps })}
        accessibilityState={{ expanded: true }}
        testID={journeyLineTestIds.hideFoldedSteps}
      >
        <FoldToggle label={moreSteps} iconName="chevron-up" />
      </Pressable>
    </LineRow>
  )
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.6,
  },
})
