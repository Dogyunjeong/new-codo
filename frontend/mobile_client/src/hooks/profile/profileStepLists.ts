import type { StepDetails, StepInspiration } from '@base/shared-types'
import type { StepLists } from './profileData'

interface BlockedPerson {
  userId: string
  username: string
}

const changeAllLists = (
  stepLists: StepLists,
  changeList: (steps: StepDetails[]) => StepDetails[],
): StepLists =>
  Object.fromEntries(
    Object.entries(stepLists).map(([tabId, steps]) => [tabId, changeList(steps)]),
  )

/** One step can be in several lists, so a change goes to all of them. */
export const changeStepInLists = (
  stepLists: StepLists,
  stepId: string,
  changeStep: (step: StepDetails) => StepDetails,
): StepLists =>
  changeAllLists(stepLists, (steps) =>
    steps.map((step) => (step.id === stepId ? changeStep(step) : step)),
  )

export const removeStepFromLists = (stepLists: StepLists, stepId: string): StepLists =>
  changeAllLists(stepLists, (steps) => steps.filter((step) => step.id !== stepId))

/** Quotes from before people could block each other only have the username. */
const isQuoteOf = ({ userId, username }: BlockedPerson, quote: StepInspiration): boolean => {
  if (quote.authorId) {
    return quote.authorId === userId
  }

  return quote.authorUsername === username
}

const removeQuoteOf = (blockedPerson: BlockedPerson, step: StepDetails): StepDetails => {
  if (!step.inspiredBy || !isQuoteOf(blockedPerson, step.inspiredBy)) {
    return step
  }

  return { ...step, inspiredBy: null }
}

/** Takes out the person's steps, and their words quoted in the steps of others. */
export const removePersonFromLists = (
  stepLists: StepLists,
  blockedPerson: BlockedPerson,
): StepLists =>
  changeAllLists(stepLists, (steps) =>
    steps
      .filter((step) => step.author.userId !== blockedPerson.userId)
      .map((step) => removeQuoteOf(blockedPerson, step)),
  )
