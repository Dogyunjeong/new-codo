import type { StepDetails } from '@base/shared-types'
import { getPersonName } from '../people/personNames'
import type { RelatedStepListItem } from './relatedStepListItem'

/** A step as one row of the related steps sheet. */
export const getRelatedStepListItem = (
  step: StepDetails,
  excerpt: string,
): RelatedStepListItem => ({
  stepId: step.id,
  personName: getPersonName(step.author),
  avatarUrl: step.author.avatarUrl,
  date: step.happenedAt,
  source: step.source,
  excerpt,
})
