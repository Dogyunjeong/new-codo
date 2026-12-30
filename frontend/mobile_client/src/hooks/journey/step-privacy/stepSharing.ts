import { PostService } from '../../../services/PostService'

/** One try to show a step to everyone */
export interface StepSharing {
  stepId: string
  sharingId: string
}

export const createStepSharing = (stepId: string): StepSharing => ({
  stepId,
  sharingId: PostService.getInstance().createSharingId(),
})
