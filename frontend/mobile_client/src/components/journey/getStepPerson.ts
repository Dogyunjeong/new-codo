import type { AuthorDetails } from '@base/shared-types'
import type { StepPerson } from '../step-line/stepPerson'

/** Someone without a name is shown by their username. */
export const getStepPerson = ({ displayName, username, avatarUrl }: AuthorDetails): StepPerson => ({
  name: displayName || username,
  avatarUrl,
})
