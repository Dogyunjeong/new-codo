import type { TFunction } from 'i18next'
import { getNamedPeople, getPersonFullName, getPersonShortName } from './peopleNames'
import type { StepPerson } from './stepPerson'
import { formatDayThisYear } from './stepTimes'

/** `it` for a step that was named just before, a date for one of the reader's own steps elsewhere */
export type RelatedStep = 'thisStep' | 'it' | { yourStepDate: Date }

interface RelatedPeople {
  people: StepPerson[]
  /** Everyone, also those not in `people`. Without it, `people` is everyone. */
  totalCount?: number
  relatedStep: RelatedStep
}

interface RelatedStepWords {
  stepWord: 'thisStep' | 'it' | 'yourDatedStep'
  /** Empty except for `yourDatedStep`, the only text that names it */
  date: string
}

const getStepWords = (relatedStep: RelatedStep, language: string): RelatedStepWords => {
  if (typeof relatedStep === 'string') {
    return { stepWord: relatedStep, date: '' }
  }

  return {
    stepWord: 'yourDatedStep',
    date: formatDayThisYear(relatedStep.yourStepDate, language),
  }
}

/** Everyone who related, or as many as have a name when there is no count */
export const getRelatedPeopleCount = (people: StepPerson[], totalCount = 0): number =>
  Math.max(getNamedPeople(people).length, totalCount)

/** "Taylor Morgan related to this step", "Sam and Priya related to it", "You and 2 others related to this step" */
export const getRelatedPeopleText = (
  { people, totalCount, relatedStep }: RelatedPeople,
  t: TFunction,
  language: string,
): string | null => {
  const [person, otherPerson] = getNamedPeople(people)

  if (!person) {
    return null
  }

  const peopleCount = getRelatedPeopleCount(people, totalCount)
  const name = getPersonShortName(person, t)
  const { stepWord, date } = getStepWords(relatedStep, language)

  if (peopleCount === 1) {
    return t(`common.stepLine.related.${stepWord}.one`, {
      name: getPersonFullName(person, t),
      date,
    })
  }

  if (peopleCount === 2 && otherPerson) {
    return t(`common.stepLine.related.${stepWord}.two`, {
      name,
      otherName: getPersonShortName(otherPerson, t),
      date,
    })
  }

  return t(`common.stepLine.related.${stepWord}.more`, { name, count: peopleCount - 1, date })
}
