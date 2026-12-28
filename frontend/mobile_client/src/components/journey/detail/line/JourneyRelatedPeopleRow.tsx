import type { StepOutcome } from '@base/shared-types'
import React from 'react'
import { RelatedPeopleRow } from '../../../step-line'
import { getStepPerson } from '../../getStepPerson'
import type { RelatedPeopleLineRow } from './journeyLineRowTypes'
import { journeyLineTestIds } from './journeyLineTestIds'

interface JourneyRelatedPeopleRowProps {
  row: RelatedPeopleLineRow
  viewerId?: string
  onStepPress: (stepId: string) => void
  onSeveralPeoplePress: (stepId: string) => void
}

const getOnlyRelatedStep = ({ peopleCount, latestStep }: StepOutcome) => {
  if (peopleCount > 1) {
    return null
  }

  return latestStep
}

/** The people who related to the step above. One person leads to their step, several to the list. */
export const JourneyRelatedPeopleRow: React.FC<JourneyRelatedPeopleRowProps> = ({
  row,
  viewerId,
  onStepPress,
  onSeveralPeoplePress,
}) => {
  const { step } = row
  const { people, peopleCount } = step.outcome
  const onlyRelatedStep = getOnlyRelatedStep(step.outcome)

  const getOnPress = () => {
    if (peopleCount > 1) {
      return () => onSeveralPeoplePress(step.id)
    }

    if (!onlyRelatedStep) {
      return undefined
    }

    return () => onStepPress(onlyRelatedStep.stepId)
  }

  return (
    <RelatedPeopleRow
      people={people.map((person) => ({
        ...getStepPerson(person),
        isMe: person.userId === viewerId,
      }))}
      totalCount={peopleCount}
      quote={onlyRelatedStep?.excerpt}
      position={row.position}
      leaves={row.leaves}
      onPress={getOnPress()}
      testID={journeyLineTestIds.relatedPeople(step.id)}
    />
  )
}
