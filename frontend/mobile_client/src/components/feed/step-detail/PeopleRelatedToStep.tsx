import type { StepOnLine } from '@base/shared-types'
import React from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { useStepActions } from '../../../hooks/feed/useStepActions'
import { getLinePosition } from '../../line'
import type { LineExit } from '../../line'
import { RelatedPeopleRow } from '../../step-line'
import { stepDetailTestIds } from './stepDetailTestIds'
import { getStepPerson } from './stepPeople'

interface PeopleRelatedToStepProps {
  step: StepOnLine
  isOwnStep: boolean
  leaves: LineExit
  onRelatedStepsPress: () => void
}

/** One person opens the step they shared after this one. Several people open the list of steps. */
export const PeopleRelatedToStep: React.FC<PeopleRelatedToStepProps> = ({
  step,
  isOwnStep,
  leaves,
  onRelatedStepsPress,
}) => {
  const { user } = useAuth()
  const { openStep } = useStepActions()
  const { people, peopleCount, latestStep } = step.outcome
  const onlyRelatedStep = peopleCount === 1 ? latestStep : null

  const openRelated = () => {
    if (onlyRelatedStep) {
      openStep(onlyRelatedStep.stepId)
      return
    }

    onRelatedStepsPress()
  }

  return (
    <RelatedPeopleRow
      people={people.map((person) => getStepPerson(person, user?.userId))}
      totalCount={peopleCount}
      quote={onlyRelatedStep?.excerpt}
      position={getLinePosition(step.moment)}
      leaves={leaves}
      // On someone else's step the branch is already drawn to Relate, right above this row.
      isBranchShown={isOwnStep}
      onPress={openRelated}
      testID={stepDetailTestIds.relatedPeople}
    />
  )
}
