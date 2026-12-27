import type { StepDetails } from '@base/shared-types'
import { PostService } from '../../services/PostService'
import { publishStepChange } from './stepChanges'

/** Something a person turns on and off for a step. */
interface StepReaction {
  isOn: (step: StepDetails) => boolean
  /** Must return the same step when it already is that way, because changes can arrive twice. */
  withReaction: (step: StepDetails, isOn: boolean) => StepDetails
  save: (stepId: string, isOn: boolean) => Promise<void>
}

interface RunningSave {
  /** What the last tap asked for */
  isWantedOn: boolean
  /** What the service has */
  isSavedOn: boolean
}

type ToggleStepReaction = (step: StepDetails) => Promise<boolean>

const createReactionToggle = ({ isOn, withReaction, save }: StepReaction): ToggleStepReaction => {
  const runningSaves = new Map<string, RunningSave>()

  const publishReaction = (stepId: string, isReactionOn: boolean) =>
    publishStepChange({
      type: 'updated',
      stepId,
      applyChange: (step) => withReaction(step, isReactionOn),
    })

  /** One request at a time, so an earlier tap can never overwrite a later one. */
  const saveUntilAsWanted = async (stepId: string, runningSave: RunningSave): Promise<void> => {
    const { isWantedOn, isSavedOn } = runningSave

    if (isWantedOn === isSavedOn) {
      return
    }

    await save(stepId, isWantedOn)
    runningSave.isSavedOn = isWantedOn

    return saveUntilAsWanted(stepId, runningSave)
  }

  /** Resolves to false when the service failed and the step was changed back. */
  return async (step) => {
    const earlierSave = runningSaves.get(step.id)

    if (earlierSave) {
      // The save that is already running picks this up and reports any failure.
      earlierSave.isWantedOn = !earlierSave.isWantedOn
      publishReaction(step.id, earlierSave.isWantedOn)
      return true
    }

    const runningSave: RunningSave = { isWantedOn: !isOn(step), isSavedOn: isOn(step) }
    runningSaves.set(step.id, runningSave)
    publishReaction(step.id, runningSave.isWantedOn)

    try {
      await saveUntilAsWanted(step.id, runningSave)
      return true
    } catch {
      return runningSave.isWantedOn === runningSave.isSavedOn
    } finally {
      runningSaves.delete(step.id)
      // Undoes a failed change, and corrects a list that was loaded during the save.
      publishReaction(step.id, runningSave.isSavedOn)
    }
  }
}

const withLike = (step: StepDetails, isLikedByMe: boolean): StepDetails => {
  if (step.isLikedByMe === isLikedByMe) {
    return step
  }

  const likesCountChange = isLikedByMe ? 1 : -1

  return { ...step, isLikedByMe, likesCount: Math.max(0, step.likesCount + likesCountChange) }
}

const withSave = (step: StepDetails, isSavedByMe: boolean): StepDetails => {
  if (step.isSavedByMe === isSavedByMe) {
    return step
  }

  return { ...step, isSavedByMe }
}

export const toggleLikeReaction = createReactionToggle({
  isOn: (step) => step.isLikedByMe,
  withReaction: withLike,
  save: (stepId, isLiked) => PostService.getInstance().setStepLiked(stepId, isLiked),
})

export const toggleSaveReaction = createReactionToggle({
  isOn: (step) => step.isSavedByMe,
  withReaction: withSave,
  save: (stepId, isSaved) => PostService.getInstance().setStepSaved(stepId, isSaved),
})
