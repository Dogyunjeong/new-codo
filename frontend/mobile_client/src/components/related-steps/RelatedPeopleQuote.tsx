import type { StepOutcome } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StepQuote } from '../cards/StepQuote'
import { getStepPerson } from '../people/getStepPerson'
import { getRelatedPeopleText } from './getRelatedPeopleText'

interface RelatedPeopleQuoteProps {
  /** Who related to the step of the card */
  outcome: StepOutcome
  readerId: string | undefined
  onStepPress: (stepId: string) => void
  onSeveralPeoplePress: () => void
  testID: string
}

/** The people who related to a step. One person is quoted and leads to their step, several to the list. */
export const RelatedPeopleQuote: React.FC<RelatedPeopleQuoteProps> = ({
  outcome,
  readerId,
  onStepPress,
  onSeveralPeoplePress,
  testID,
}) => {
  const { t, i18n } = useTranslation()
  const { peopleCount, latestStep } = outcome
  const people = outcome.people.map((person) => getStepPerson(person, readerId))
  // Unknown once the person who wrote it is blocked; the list then still has the other one's step.
  const onlyRelatedStep = peopleCount === 1 ? latestStep : null
  const text = getRelatedPeopleText(
    { people, totalCount: peopleCount, relatedStep: 'thisStep' },
    t,
    i18n.language,
  )

  if (!text) {
    return null
  }

  if (onlyRelatedStep) {
    return (
      <StepQuote
        people={people}
        text={text}
        excerpt={onlyRelatedStep.excerpt}
        onPress={() => onStepPress(onlyRelatedStep.stepId)}
        accessibilityHint={t('common.cards.openStepHint')}
        testID={testID}
      />
    )
  }

  return (
    <StepQuote
      people={people}
      text={text}
      onPress={onSeveralPeoplePress}
      accessibilityHint={t('common.step.relatedListHint')}
      testID={testID}
    />
  )
}
