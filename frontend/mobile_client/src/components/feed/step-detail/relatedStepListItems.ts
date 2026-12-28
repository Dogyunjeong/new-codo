import type { StepDetails } from '@base/shared-types'
import type { RelatedStepListItem } from '../../related-steps'
import { getPersonName } from '../personNames'

/** A step as one row of the sheet, its words on one line of text. */
export const getRelatedStepListItem = (step: StepDetails): RelatedStepListItem => ({
  stepId: step.id,
  personName: getPersonName(step.author),
  avatarUrl: step.author.avatarUrl,
  date: step.happenedAt,
  excerpt: step.content.replace(/\s+/g, ' ').trim(),
})
