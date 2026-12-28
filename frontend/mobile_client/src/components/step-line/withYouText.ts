import type { TFunction } from 'i18next'
import { getNamedPeople, getPersonShortName, getShortName } from './peopleNames'
import type { StepPerson } from './stepPerson'

interface PeopleWithAuthor {
  people: StepPerson[]
  /** Everyone, also those not in `people`. Without it, `people` is everyone. */
  totalCount?: number
}

interface PeopleWithOtherAuthor extends PeopleWithAuthor {
  authorName: string
}

/** "Priya and 86 others are with you" */
export const getWithYouTextOnYourStep = (
  { people, totalCount = 0 }: PeopleWithAuthor,
  t: TFunction,
): string | null => {
  const isReaderCounted = people.some(({ isMe }) => isMe)
  const names = getNamedPeople(people)
    .filter(({ isMe }) => !isMe)
    .map((person) => getPersonShortName(person, t))
  const peopleCount = Math.max(names.length, isReaderCounted ? totalCount - 1 : totalCount)
  const [name, otherName] = names

  if (peopleCount === 0) {
    return null
  }

  if (!name) {
    return t('common.stepLine.withYou.onYourStep.withoutNames', { count: peopleCount })
  }

  if (peopleCount === 1) {
    return t('common.stepLine.withYou.onYourStep.one', { name })
  }

  if (peopleCount === 2 && otherName) {
    return t('common.stepLine.withYou.onYourStep.two', { name, otherName })
  }

  return t('common.stepLine.withYou.onYourStep.more', { name, count: peopleCount - 1 })
}

/** "Priya and 86 others are with Emma", or "87 people are with Emma" without names. */
export const getWithYouTextOnOtherStep = (
  { people, totalCount = 0, authorName }: PeopleWithOtherAuthor,
  t: TFunction,
): string | null => {
  const namedPeople = getNamedPeople(people)
  const names = namedPeople.map((person) => getPersonShortName(person, t))
  const peopleCount = Math.max(names.length, totalCount)
  const authorShortName = getShortName(authorName)
  const [name, otherName] = names

  if (!authorShortName || peopleCount === 0) {
    return null
  }

  if (!name) {
    return t('common.stepLine.withYou.onOtherStep.withoutNames', {
      count: peopleCount,
      authorName: authorShortName,
    })
  }

  if (peopleCount === 1 && namedPeople[0].isMe) {
    return t('common.stepLine.withYou.onOtherStep.onlyYou', { authorName: authorShortName })
  }

  if (peopleCount === 1) {
    return t('common.stepLine.withYou.onOtherStep.one', { name, authorName: authorShortName })
  }

  if (peopleCount === 2 && otherName) {
    return t('common.stepLine.withYou.onOtherStep.two', {
      name,
      otherName,
      authorName: authorShortName,
    })
  }

  return t('common.stepLine.withYou.onOtherStep.more', {
    name,
    count: peopleCount - 1,
    authorName: authorShortName,
  })
}
