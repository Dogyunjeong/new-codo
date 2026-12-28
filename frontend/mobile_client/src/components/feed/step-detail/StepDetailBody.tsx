import type { StepOnLine } from '@base/shared-types'
import React from 'react'
import { View } from 'react-native'
import { useAuth } from '../../../contexts/AuthContext'
import { getLinePosition } from '../../line'
import { OtherPersonStepActions } from './OtherPersonStepActions'
import { OwnStepCommentsRow } from './OwnStepCommentsRow'
import { PeopleRelatedToStep } from './PeopleRelatedToStep'
import { StepItself } from './StepItself'
import { StepLineEndRow } from './StepLineEndRow'
import { StepsBeforeThis } from './StepsBeforeThis'
import { getExitToLineEnd, getStepLineEnd } from './stepLineEnd'

interface StepDetailBodyProps {
  step: StepOnLine
  onCommentPress: () => void
  onRelatePress: () => void
  onRelatedStepsPress: () => void
  onNextStepPromptPress: () => void
}

/** The step on its author's line, between the steps before and after it. */
export const StepDetailBody: React.FC<StepDetailBodyProps> = ({
  step,
  onCommentPress,
  onRelatePress,
  onRelatedStepsPress,
  onNextStepPromptPress,
}) => {
  const { user } = useAuth()
  const isOwnStep = step.author.userId === user?.userId
  const lineEnd = getStepLineEnd(step, isOwnStep)
  const exitToLineEnd = getExitToLineEnd(lineEnd, step.moment)
  const hasRelatedPeople = step.outcome.people.length > 0
  // The related people stand between the actions and the end of the line.
  const exitFromActions = hasRelatedPeople ? getLinePosition(step.moment) : exitToLineEnd

  return (
    <View>
      <StepsBeforeThis step={step} />
      <StepItself step={step} isOwnStep={isOwnStep} />
      {isOwnStep && (
        <OwnStepCommentsRow step={step} leaves={exitFromActions} onPress={onCommentPress} />
      )}
      {!isOwnStep && (
        <OtherPersonStepActions
          step={step}
          leaves={exitFromActions}
          onCommentPress={onCommentPress}
          onRelatePress={onRelatePress}
        />
      )}
      {hasRelatedPeople && (
        <PeopleRelatedToStep
          step={step}
          isOwnStep={isOwnStep}
          leaves={exitToLineEnd}
          onRelatedStepsPress={onRelatedStepsPress}
        />
      )}
      <StepLineEndRow
        step={step}
        lineEnd={lineEnd}
        onNextStepPromptPress={onNextStepPromptPress}
      />
    </View>
  )
}
