import type { AuthorDetails } from '@base/shared-types'
import type { StepPerson } from '../../step-line/stepPerson'
import { getPersonName } from '../personNames'

export const getStepPerson = (author: AuthorDetails, readerId: string | undefined): StepPerson => ({
  name: getPersonName(author),
  avatarUrl: author.avatarUrl,
  isMe: author.userId === readerId,
})
