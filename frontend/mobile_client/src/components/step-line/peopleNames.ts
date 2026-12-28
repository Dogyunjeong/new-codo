import type { TFunction } from 'i18next'
import { getFirstName } from '../feed/personNames'
import type { StepPerson } from './stepPerson'

export const getShortName = (name: string): string =>
  getFirstName({ displayName: name, username: '' })

/** The reader first, then the others in their own order. People without a name are left out. */
export const getNamedPeople = (people: StepPerson[]): StepPerson[] => {
  const namedPeople = people.filter(({ name, isMe }) => isMe || name.trim() !== '')

  return [...namedPeople.filter(({ isMe }) => isMe), ...namedPeople.filter(({ isMe }) => !isMe)]
}

/** "You", or a first name */
export const getPersonShortName = ({ name, isMe }: StepPerson, t: TFunction): string => {
  if (isMe) {
    return t('common.stepLine.you')
  }

  return getShortName(name)
}

/** "You", or a full name */
export const getPersonFullName = ({ name, isMe }: StepPerson, t: TFunction): string => {
  if (isMe) {
    return t('common.stepLine.you')
  }

  return name.trim()
}
