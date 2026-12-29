import type { StepOnLine } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../../contexts/AuthContext'
import { useStepActions } from '../../../hooks/feed/useStepActions'
import { StepQuote } from '../../cards/StepQuote'
import { getRelatedPeopleText } from '../../step-line/relatedPeopleText'
import { stepDetailTestIds } from './stepDetailTestIds'
import { getStepPerson } from './stepPeople'

interface PeopleRelatedToStepProps {
  step: StepOnLine
  onRelatedStepsPress: () => void
}

/** One person opens the step they shared after this one. Several people open the list of steps. */
export const PeopleRelatedToStep: React.FC<PeopleRelatedToStepProps> = ({
  step,
  onRelatedStepsPress,
}) => {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const { openStep } = useStepActions()
  const { peopleCount, latestStep } = step.outcome
  const people = step.outcome.people.map((person) => getStepPerson(person, user?.userId))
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
        onPress={() => openStep(onlyRelatedStep.stepId)}
        accessibilityHint={t('common.cards.openStepHint')}
        testID={stepDetailTestIds.relatedPeople}
      />
    )
  }

  return (
    <StepQuote
      people={people}
      text={text}
      onPress={onRelatedStepsPress}
      accessibilityHint={t('common.stepLine.relatedListHint')}
      testID={stepDetailTestIds.relatedPeople}
    />
  )
}
