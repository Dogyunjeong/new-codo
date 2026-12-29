import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Pill } from '../common/Pill'
import { PrivateStepMark } from '../step-visibility/PrivateStepMark'
import { getStepMarkLabels } from './getStepMarkLabels'
import { HashtagPill } from './HashtagPill'
import { isStepSeenOnlyByAuthor } from './isStepSeenOnlyByAuthor'

interface StepTagsProps {
  step: StepDetails
  onHashtagPress?: (hashtag: string) => void
}

/** One row for all that marks a step: "Only you", "Milestone", its moment and its hashtags. */
export const StepTags: React.FC<StepTagsProps> = ({ step, onHashtagPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const markLabels = getStepMarkLabels(step, t)
  const isPrivate = isStepSeenOnlyByAuthor(step)

  if (!isPrivate && markLabels.length === 0 && step.hashtags.length === 0) {
    return null
  }

  return (
    <View style={styles.tags}>
      {isPrivate && <PrivateStepMark />}
      {markLabels.map((markLabel) => (
        <Pill key={markLabel} label={markLabel} />
      ))}
      {step.hashtags.map((hashtag) => (
        <HashtagPill
          key={hashtag}
          hashtag={hashtag}
          onPress={onHashtagPress && (() => onHashtagPress(hashtag))}
        />
      ))}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    tags: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
  })
