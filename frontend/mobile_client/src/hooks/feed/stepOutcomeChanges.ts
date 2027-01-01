import type { StepOutcome } from '@base/shared-types'

/** Takes a person out of who related to a step. */
export const withoutRelatedPerson = (outcome: StepOutcome, userId: string): StepOutcome => {
  const people = outcome.people.filter((person) => person.userId !== userId)
  // Only the first few people are known, so the count stays when this person is not one of them.
  const removedPeopleCount = outcome.people.length - people.length
  const isLatestStepTheirs = outcome.latestStep?.author.userId === userId

  return {
    people,
    peopleCount: outcome.peopleCount - removedPeopleCount,
    latestStep: isLatestStepTheirs ? null : outcome.latestStep,
  }
}

/** Takes a deleted step, and the person who wrote it, out of who related to a step. */
export const withoutDeletedRelatedStep = (outcome: StepOutcome, stepId: string): StepOutcome => {
  if (outcome.latestStep?.stepId !== stepId) {
    return outcome
  }

  return withoutRelatedPerson(outcome, outcome.latestStep.author.userId)
}
