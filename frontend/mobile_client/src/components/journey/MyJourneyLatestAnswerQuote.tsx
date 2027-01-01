import type { StepAnswer } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StepQuote } from '../cards/StepQuote'
import { getStepShortText } from '../cards/getStepShortText'
import { getRelatedPeopleText } from '../related-steps/getRelatedPeopleText'
import { getStepPerson } from '../people/getStepPerson'
import { myJourneysTestIds } from './myJourneysTestIds'

interface MyJourneyLatestAnswerQuoteProps {
  journeyId: string
  latestAnswer: StepAnswer
  onStepPress: (stepId: string) => void
}

/** The last person who related to a step of this journey. */
export const MyJourneyLatestAnswerQuote: React.FC<MyJourneyLatestAnswerQuoteProps> = ({
  journeyId,
  latestAnswer: { ownStep, answer },
  onStepPress,
}) => {
  const { t, i18n } = useTranslation()
  const person = getStepPerson(answer.author)
  const text = getRelatedPeopleText(
    { people: [person], relatedStep: { yourStepDate: ownStep.happenedAt } },
    t,
    i18n.language,
  )

  if (!text) {
    return null
  }

  return (
    <StepQuote
      people={[person]}
      text={text}
      excerpt={getStepShortText({ text: answer.excerpt, hasPhotos: answer.hasPhotos }, t)}
      onPress={() => onStepPress(answer.stepId)}
      accessibilityHint={t('common.cards.openStepHint')}
      testID={myJourneysTestIds.latestAnswer(journeyId)}
    />
  )
}
