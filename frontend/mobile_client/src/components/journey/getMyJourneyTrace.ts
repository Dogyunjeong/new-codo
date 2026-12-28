import type { OwnJourney, StepMark } from '@base/shared-types'
import type { JourneyTraceStep } from '../line'

interface MyJourneyTraceDetails {
  steps: JourneyTraceStep[]
  /** The step that gets the other person's curve. */
  relatedStepId?: string
}

const getTraceStep = ({ stepId, happenedAt, moment, isMilestone }: StepMark): JourneyTraceStep => ({
  id: stepId,
  date: happenedAt,
  moment,
  isMilestone,
})

/** The latest answer can be to a step too old for the short line. It then has no curve. */
export const getMyJourneyTrace = ({
  latestSteps,
  latestAnswer,
}: Pick<OwnJourney, 'latestSteps' | 'latestAnswer'>): MyJourneyTraceDetails => ({
  steps: latestSteps.map(getTraceStep),
  relatedStepId: latestSteps.find(({ stepId }) => stepId === latestAnswer?.ownStep.stepId)?.stepId,
})
