import type { AuthorDetails } from '@base/shared-types'
import { getPersonName } from './personNames'
import type { StepPerson } from './stepPerson'

/** Someone shown beside a step. With a `readerId` the reader is told apart, to be written as "You". */
export const getStepPerson = (author: AuthorDetails, readerId?: string): StepPerson => ({
  name: getPersonName(author),
  avatarUrl: author.avatarUrl,
  isMe: author.userId === readerId,
})
