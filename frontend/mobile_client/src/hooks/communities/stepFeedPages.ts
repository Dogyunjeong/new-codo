import type { StepDetails, StepPage } from '@base/shared-types'

export type LoadStepPage = (cursor?: string) => Promise<StepPage>

/** Leaves out the steps that are already listed: pages overlap when steps are shared meanwhile. */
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

/** Adds the next page to the listed steps. Goes on to the page after it when it has nothing new. */
export const loadStepsAfter = async (
  loadPage: LoadStepPage,
  listedSteps: StepDetails[],
  cursor?: string,
): Promise<StepPage> => {
  const { steps, nextCursor } = await loadPage(cursor)
  const newSteps = getNewSteps(listedSteps, steps)

  if (newSteps.length === 0 && nextCursor) {
    return loadStepsAfter(loadPage, listedSteps, nextCursor)
  }

  return { steps: [...listedSteps, ...newSteps], nextCursor }
}
