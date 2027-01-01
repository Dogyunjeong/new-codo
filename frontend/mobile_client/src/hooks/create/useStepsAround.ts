import type { StepNeighbors } from '@base/shared-types'
import { useEffect, useMemo, useState } from 'react'
import { getStepsAround, requestStepsAround, StepsAroundAnswer } from './stepsAroundRequest'

/**
 * The own steps that the new one stands between in its journey. Both are empty when they
 * can't be loaded: the step can be shared without them.
 */
export const useStepsAround = (
  journeyId: string | null,
  happenedAt: Date | null,
  newStepId: string
): StepNeighbors => {
  const [answer, setAnswer] = useState<StepsAroundAnswer | null>(null)
  const happenedAtTime = happenedAt?.getTime() ?? null

  const request = useMemo(
    () => (journeyId === null ? null : { journeyId, happenedAtTime }),
    [journeyId, happenedAtTime]
  )

  useEffect(() => {
    if (!request) {
      return
    }

    return requestStepsAround(request, setAnswer)
  }, [request])

  return getStepsAround(request, answer, newStepId)
}
