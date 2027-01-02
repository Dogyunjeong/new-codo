import type { StepDetails, StepPage } from '@base/shared-types'
import type { StepChangeRecord } from '../feed/stepChangeRecord'
import type { StepChange } from '../feed/stepChanges'

export type LoadStepPage = (cursor?: string) => Promise<StepPage>

interface NewStepsRequest {
  loadPage: LoadStepPage
  /** Left out of the answer: pages overlap when steps are shared meanwhile. */
  listedSteps: StepDetails[]
  cursor?: string
  /** Its changes are applied to pages that were requested before them. */
  stepChangeRecord: StepChangeRecord
}

const getNewSteps = (listedSteps: StepDetails[], steps: StepDetails[]): StepDetails[] => {
  const listedStepIds = new Set(listedSteps.map((step) => step.id))

  return steps.filter((step) => {
    if (listedStepIds.has(step.id)) {
      return false
    }

    listedStepIds.add(step.id)
    return true
  })
}

/** A step made private stays here, hidden by `getStepFeedView`: a failed save makes it public again. */
export const applyStepChange = (steps: StepDetails[], change: StepChange): StepDetails[] => {
  switch (change.type) {
    case 'updated':
      return steps.map((step) => (step.id === change.stepId ? change.applyChange(step) : step))
    case 'deleted':
      return steps.filter((step) => step.id !== change.stepId)
    case 'authorBlocked':
      return steps.filter((step) => step.author.userId !== change.userId)
  }
}

/** The steps of the next page. Goes on to the page after it when it has nothing new. */
export const loadNewSteps = async (request: NewStepsRequest): Promise<StepPage> => {
  const { loadPage, listedSteps, cursor, stepChangeRecord } = request
  const getChangesDuringLoad = stepChangeRecord.trackChanges()
  const { steps, nextCursor } = await loadPage(cursor)
  const currentSteps = getChangesDuringLoad().reduce(applyStepChange, steps)
  const newSteps = getNewSteps(listedSteps, currentSteps)

  if (newSteps.length === 0 && nextCursor) {
    return loadNewSteps({ ...request, cursor: nextCursor })
  }

  return { steps: newSteps, nextCursor }
}
