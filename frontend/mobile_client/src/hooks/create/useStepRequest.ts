import type { StepDetails } from '@base/shared-types'
import { useCallback, useEffect, useState } from 'react'

interface UseStepRequestOptions {
  /** What to ask for. Null asks for nothing. */
  requestText: string | null
  /** Define it outside the component: a new function loads again. */
  loadSteps: (requestText: string) => Promise<StepDetails[]>
  /** Waits this long for the request to stop changing. */
  delayMs?: number
}

interface StepAnswer {
  requestText: string
  attempt: number
  steps: StepDetails[]
  hasFailed: boolean
}

export interface StepRequestState {
  steps: StepDetails[]
  isLoading: boolean
  hasFailed: boolean
  retry: () => void
}

/** Loads a list of steps. Only the answer to the newest request is ever shown. */
export const useStepRequest = ({
  requestText,
  loadSteps,
  delayMs = 0,
}: UseStepRequestOptions): StepRequestState => {
  const [attempt, setAttempt] = useState(0)
  const [answer, setAnswer] = useState<StepAnswer | null>(null)

  useEffect(() => {
    if (requestText === null) {
      return
    }

    let isNewestRequest = true

    const load = async () => {
      const steps = await loadSteps(requestText).catch(() => null)

      if (isNewestRequest) {
        setAnswer({ requestText, attempt, steps: steps ?? [], hasFailed: steps === null })
      }
    }

    const timer = setTimeout(load, delayMs)

    return () => {
      isNewestRequest = false
      clearTimeout(timer)
      // Without this, asking for the same text again would first show its old answer.
      setAnswer(null)
    }
  }, [requestText, attempt, loadSteps, delayMs])

  const retry = useCallback(() => setAttempt((previousAttempt) => previousAttempt + 1), [])

  const isAnswered = answer?.requestText === requestText && answer?.attempt === attempt

  return {
    steps: isAnswered ? answer.steps : [],
    isLoading: requestText !== null && !isAnswered,
    hasFailed: isAnswered && answer.hasFailed,
    retry,
  }
}
