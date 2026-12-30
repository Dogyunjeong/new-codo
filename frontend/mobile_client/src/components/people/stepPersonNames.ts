import type { TFunction } from 'i18next'
import { getFirstName } from './personNames'
import type { StepPerson } from './stepPerson'

/** The reader first, then the others in their own order. People without a name are left out. */
export const getNamedPeople = (people: StepPerson[]): StepPerson[] => {
  const namedPeople = people.filter(({ name, isMe }) => isMe || name.trim() !== '')

  return [...namedPeople.filter(({ isMe }) => isMe), ...namedPeople.filter(({ isMe }) => !isMe)]
}

/** "You", or a first name */
export const getPersonShortName = ({ name, isMe }: StepPerson, t: TFunction): string => {
  if (isMe) {
    return t('common.step.you')
  }

  return getFirstName({ displayName: name, username: '' })
}

/** "You", or a full name */
export const getPersonFullName = ({ name, isMe }: StepPerson, t: TFunction): string => {
  if (isMe) {
    return t('common.step.you')
  }

  return name.trim()
}
