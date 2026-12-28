import type { TFunction } from 'i18next'
import type { StepPerson } from './stepPerson'
import { getWithYouTextOnOtherStep, getWithYouTextOnYourStep } from './withYouText'

interface StepAnswers {
  people: StepPerson[]
  totalCount?: number
  commentsCount?: number
  /** For a step of someone else */
  otherAuthorName?: string
}

const getWithYouText = (
  { people, totalCount, otherAuthorName }: StepAnswers,
  t: TFunction,
): string | null => {
  if (otherAuthorName === undefined) {
    return getWithYouTextOnYourStep({ people, totalCount }, t)
  }

  return getWithYouTextOnOtherStep({ people, totalCount, authorName: otherAuthorName }, t)
}

/** "Priya and 86 others are with you, 14 comments" */
export const getStepAnswersText = (answersOfStep: StepAnswers, t: TFunction): string | null => {
  const { commentsCount = 0 } = answersOfStep
  const answers = [
    getWithYouText(answersOfStep, t),
    commentsCount > 0 ? t('common.cards.commentsCount', { count: commentsCount }) : null,
  ].filter((answer) => answer !== null)

  if (answers.length === 0) {
    return null
  }

  return answers.join(', ')
}
