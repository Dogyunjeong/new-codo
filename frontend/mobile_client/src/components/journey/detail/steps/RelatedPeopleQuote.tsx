import type { JourneyLineStep } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StepQuote } from '../../../cards/StepQuote'
import { getRelatedPeopleText } from '../../../step-line/relatedPeopleText'
import { getStepPerson } from '../../getStepPerson'
import { journeyStepsTestIds } from './journeyStepsTestIds'

interface RelatedPeopleQuoteProps {
  step: JourneyLineStep
  viewerId?: string
  onStepPress: (stepId: string) => void
  onSeveralPeoplePress: (stepId: string) => void
}

/** The people who related to a step. One person is quoted and leads to their step, several to the list. */
export const RelatedPeopleQuote: React.FC<RelatedPeopleQuoteProps> = ({
  step,
  viewerId,
  onStepPress,
  onSeveralPeoplePress,
}) => {
  const { t, i18n } = useTranslation()
  const { people, peopleCount, latestStep } = step.outcome
  const stepPeople = people.map((person) => ({
    ...getStepPerson(person),
    isMe: person.userId === viewerId,
  }))
  const text = getRelatedPeopleText(
    { people: stepPeople, totalCount: peopleCount, relatedStep: 'thisStep' },
    t,
    i18n.language,
  )

  if (!text) {
    return null
  }

  const sharedProps = {
    people: stepPeople,
    text,
    testID: journeyStepsTestIds.relatedPeople(step.id),
  }

  if (peopleCount > 1) {
    return (
      <StepQuote
        {...sharedProps}
        onPress={() => onSeveralPeoplePress(step.id)}
        accessibilityHint={t('common.stepLine.relatedListHint')}
      />
    )
  }

  return (
    <StepQuote
      {...sharedProps}
      excerpt={latestStep?.excerpt}
      onPress={latestStep ? () => onStepPress(latestStep.stepId) : undefined}
      accessibilityHint={t('common.cards.openStepHint')}
    />
  )
}
