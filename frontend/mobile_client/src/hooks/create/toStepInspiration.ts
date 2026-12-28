import type { StepDetails } from '@base/shared-types'
import type { NewStepInspiration } from '../../components/create/newStepTypes'

/**
 * The same length as INSPIRATION_EXCERPT_LENGTH in
 * packages/shared-api-controllers/src/firestore/stepContent.mts, which the
 * package does not export. The quote then reads the same before and after sharing.
 */
const INSPIRATION_EXCERPT_LENGTH = 120

const toInspirationExcerpt = (content: string): string => {
  if (content.length <= INSPIRATION_EXCERPT_LENGTH) {
    return content
  }

  return `${content.slice(0, INSPIRATION_EXCERPT_LENGTH).trimEnd()}…`
}

export const toStepInspiration = (step: StepDetails): NewStepInspiration => ({
  stepId: step.id,
  authorUsername: step.author.username,
  authorDisplayName: step.author.displayName,
  authorAvatarUrl: step.author.avatarUrl,
  excerpt: toInspirationExcerpt(step.content),
  moment: step.moment,
})
