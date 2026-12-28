import type { JourneyLineStep } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, Text } from 'react-native'
import type { Theme } from '../../../../constants/theme'
import { useThemedStyles } from '../../../../hooks/useThemedStyles'
import { LineFold } from '../../../line'
import { FoldToggle } from './FoldToggle'
import { getFoldedStepsText } from './getFoldedStepsText'
import { journeyLineTestIds } from './journeyLineTestIds'

interface JourneyFoldRowProps {
  foldedSteps: JourneyLineStep[]
  onPress: () => void
}

const getFoldedWords = (foldedSteps: JourneyLineStep[]) =>
  foldedSteps
    .map(({ content }) => content.trim())
    .filter(Boolean)
    .join(' ')

/** The middle of a long journey, folded into a taste of its words. Opens in place. */
export const JourneyFoldRow: React.FC<JourneyFoldRowProps> = ({ foldedSteps, onPress }) => {
  const styles = useThemedStyles(createStyles)
  const { t } = useTranslation()
  const moreSteps = getFoldedStepsText(foldedSteps, t)
  const foldedWords = getFoldedWords(foldedSteps)

  return (
    <LineFold position="middle" stepsCount={foldedSteps.length}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        accessibilityRole="button"
        accessibilityLabel={t('journey.detail.foldedSteps.showLabel', { moreSteps })}
        accessibilityState={{ expanded: false }}
        testID={journeyLineTestIds.showFoldedSteps}
      >
        {foldedWords !== '' && (
          <Text style={styles.words} numberOfLines={3}>
            {foldedWords}
          </Text>
        )}
        <FoldToggle label={moreSteps} iconName="chevron-down" />
      </Pressable>
    </LineFold>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      minHeight: 44,
      justifyContent: 'center',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
    buttonPressed: {
      opacity: 0.6,
    },
    words: {
      ...theme.typography.body,
      color: theme.colors.secondaryText,
    },
  })
