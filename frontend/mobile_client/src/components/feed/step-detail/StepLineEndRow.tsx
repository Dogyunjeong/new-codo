import type { StepOnLine } from '@base/shared-types'
import React from 'react'
import { useStepActions } from '../../../hooks/feed/useStepActions'
import { isStepSeenOnlyByAuthor } from '../../cards/isStepSeenOnlyByAuthor'
import { getLinePosition } from '../../line'
import { NextStepPrompt, NextStepRow } from '../../step-line'
import { stepDetailTestIds } from './stepDetailTestIds'
import type { StepLineEnd } from './stepLineEnd'
import { WhereAuthorIsNowRow } from './WhereAuthorIsNowRow'

interface StepLineEndRowProps {
  step: StepOnLine
  lineEnd: StepLineEnd
  onNextStepPromptPress: () => void
}

/** What came after the step, or the open end of its journey. */
export const StepLineEndRow: React.FC<StepLineEndRowProps> = ({
  step,
  lineEnd,
  onNextStepPromptPress,
}) => {
  const { openStep } = useStepActions()
  const { nextStep, journey } = step
  const position = getLinePosition(step.moment)

  switch (lineEnd) {
    case 'nextStep':
      return (
        nextStep && (
          <NextStepRow
            text={nextStep.excerpt}
            hasPhotos={nextStep.hasPhotos}
            date={nextStep.happenedAt}
            isPrivate={isStepSeenOnlyByAuthor({ isPrivate: nextStep.isPrivate, journey })}
            previousStepPosition={position}
            previousStepDate={step.happenedAt}
            moment={nextStep.moment}
            isMilestone={nextStep.isMilestone}
            onPress={() => openStep(nextStep.stepId)}
            testID={stepDetailTestIds.nextStep}
          />
        )
      )
    case 'whereAuthorIsNow':
      return <WhereAuthorIsNowRow step={step} />
    case 'whatHappenedNext':
      return (
        <NextStepPrompt
          lastStepDate={step.happenedAt}
          position={position}
          onPress={onNextStepPromptPress}
          testID={stepDetailTestIds.nextStepPrompt}
        />
      )
    case 'none':
      return null
  }
}
