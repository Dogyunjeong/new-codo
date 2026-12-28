import type { JourneyTraceStep } from './journeyTraceTypes'

/**
 * Leaves out steps when there are more than fit beside each other. The first
 * and the last step always stay. The steps between them form even groups that
 * show one step each, a milestone when the group has one. A group with steps
 * from `keptStepIds` shows all of those instead.
 */
export const pickTraceSteps = (
  steps: JourneyTraceStep[],
  mostSteps: number,
  keptStepIds: string[] = [],
): JourneyTraceStep[] => {
  if (steps.length <= Math.max(2, mostSteps)) {
    return steps
  }

  const getKeptSteps = (group: JourneyTraceStep[]) =>
    group.filter((step) => keptStepIds.includes(step.id))

  const pickFromGroup = (group: JourneyTraceStep[]) => {
    const keptSteps = getKeptSteps(group)

    if (keptSteps.length > 0) {
      return keptSteps
    }

    return [group.find((step) => step.isMilestone) ?? group[Math.floor(group.length / 2)]]
  }

  const firstStep = steps[0]
  const lastStep = steps[steps.length - 1]
  const stepsBetween = steps.slice(1, -1)
  const groupsCount = Math.max(0, mostSteps - 2)

  if (groupsCount === 0) {
    return [firstStep, ...getKeptSteps(stepsBetween), lastStep]
  }

  const getGroupStart = (index: number) => Math.floor((index * stepsBetween.length) / groupsCount)
  const pickedSteps = Array.from({ length: groupsCount }, (_, index) =>
    pickFromGroup(stepsBetween.slice(getGroupStart(index), getGroupStart(index + 1))),
  )

  return [firstStep, ...pickedSteps.flat(), lastStep]
}
