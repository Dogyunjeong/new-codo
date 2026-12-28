import type { StepOnLine } from '@base/shared-types'
import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useStepActions } from '../../../hooks/feed/useStepActions'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { isStepSeenOnlyByAuthor } from '../../cards/isStepSeenOnlyByAuthor'
import { getLinePosition } from '../../line'
import { InspiredByRow, PreviousStepRow } from '../../step-line'
import { getPersonName } from '../personNames'
import { stepDetailTestIds } from './stepDetailTestIds'

interface StepsBeforeThisProps {
  step: StepOnLine
}

/** Where this step came from: the author's step before it, and the step that inspired it. */
export const StepsBeforeThis: React.FC<StepsBeforeThisProps> = ({ step }) => {
  const styles = useThemedStyles(createStyles)
  const { openStep } = useStepActions()
  const { previousStep, inspiredBy } = step
  const position = getLinePosition(step.moment)

  if (!previousStep && !inspiredBy) {
    return null
  }

  return (
    <View style={styles.stepsBefore}>
      {previousStep && (
        <PreviousStepRow
          text={previousStep.excerpt}
          hasPhotos={previousStep.hasPhotos}
          date={previousStep.happenedAt}
          isPrivate={isStepSeenOnlyByAuthor({
            isPrivate: previousStep.isPrivate,
            journey: step.journey,
          })}
          nextStepDate={step.happenedAt}
          moment={previousStep.moment}
          isMilestone={previousStep.isMilestone}
          leaves={position}
          onPress={() => openStep(previousStep.stepId)}
          testID={stepDetailTestIds.previousStep}
        />
      )}
      {inspiredBy && (
        <InspiredByRow
          authorName={getPersonName({
            displayName: inspiredBy.authorDisplayName ?? '',
            username: inspiredBy.authorUsername,
          })}
          authorAvatarUrl={inspiredBy.authorAvatarUrl}
          quote={inspiredBy.excerpt}
          position={position}
          isBeforeFirstStep={!previousStep}
          onPress={() => openStep(inspiredBy.stepId)}
          testID={stepDetailTestIds.inspiredBy}
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    stepsBefore: {
      paddingTop: theme.spacing.lg,
    },
  })
