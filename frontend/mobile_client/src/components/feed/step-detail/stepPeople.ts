import type { AuthorDetails, StepOnLine } from '@base/shared-types'
import type { StepPerson } from '../../step-line/stepPerson'
import { getPersonName } from '../personNames'

export const getStepPerson = (author: AuthorDetails, readerId: string | undefined): StepPerson => ({
  name: getPersonName(author),
  avatarUrl: author.avatarUrl,
  isMe: author.userId === readerId,
})

/** `likedBy` leaves out the reader, so they are put first when they are with the author too. */
export const getWithYouPeople = (
  { likedBy, isLikedByMe }: Pick<StepOnLine, 'likedBy' | 'isLikedByMe'>,
  reader: StepPerson
): StepPerson[] => {
  const otherPeople = likedBy.map((person) => getStepPerson(person, undefined))

  if (!isLikedByMe) {
    return otherPeople
  }

  return [reader, ...otherPeople]
}
