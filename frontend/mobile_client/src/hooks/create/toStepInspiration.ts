import { toInspirationExcerpt } from '@base/shared-api-controllers/inspiration-excerpt'
import type { StepDetails, StepInspiration } from '@base/shared-types'

export const toStepInspiration = (step: StepDetails): StepInspiration => ({
  stepId: step.id,
  authorUsername: step.author.username,
  authorDisplayName: step.author.displayName,
  authorAvatarUrl: step.author.avatarUrl,
  excerpt: toInspirationExcerpt(step.content),
})
