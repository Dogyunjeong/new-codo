import type { JourneyLineStep } from '@base/shared-types'
import type { StepPerson } from '../../../step-line'
import { getStepPerson } from '../../getStepPerson'
import type { JourneyLineReader } from './journeyLineReader'

interface StepAnswers {
  withYouPeople?: StepPerson[]
  withYouCount: number
  otherAuthorName?: string
  commentsCount?: number
}

/** The people with someone else are not loaded, so only the reader is known */
const getReaderWithOwner = ({ isLikedByMe }: JourneyLineStep): StepPerson[] => {
  if (!isLikedByMe) {
    return []
  }

  return [{ name: '', isMe: true }]
}

const getPeopleWithOwner = (step: JourneyLineStep): StepPerson[] => {
  const otherPeople = step.likedBy.map(getStepPerson)

  if (!step.isLikedByMe) {
    return otherPeople
  }

  return [{ ...getStepPerson(step.author), isMe: true }, ...otherPeople]
}

/** The owner reads who is with them and how many comments there are, a visitor only how many people and whether they are one of them */
export const getStepAnswers = (
  step: JourneyLineStep,
  { isOwnJourney, ownerFirstName }: JourneyLineReader
): StepAnswers => {
  if (!isOwnJourney) {
    return {
      withYouPeople: getReaderWithOwner(step),
      withYouCount: step.likesCount,
      otherAuthorName: ownerFirstName,
    }
  }

  return {
    withYouPeople: getPeopleWithOwner(step),
    withYouCount: step.likesCount,
    commentsCount: step.commentsCount,
  }
}
