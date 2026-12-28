import type { TFunction } from 'i18next'
import type { StepPerson } from './stepPerson'
import { getWithYouTextOnYourStep } from './withYouText'

interface StepAnswers {
  people: StepPerson[]
  totalCount?: number
  commentsCount?: number
}

/** "Priya and 86 others are with you, 14 comments", for the author's own step. */
export const getStepAnswersText = (
  { people, totalCount, commentsCount = 0 }: StepAnswers,
  t: TFunction,
): string | null => {
  const answers = [
    getWithYouTextOnYourStep({ people, totalCount }, t),
    commentsCount > 0 ? t('common.cards.commentsCount', { count: commentsCount }) : null,
  ].filter((answer) => answer !== null)

  if (answers.length === 0) {
    return null
  }

  return answers.join(', ')
}
