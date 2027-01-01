import type { StepDetails } from '@base/shared-types'
import { useMemo } from 'react'
import { useOpenStepLink } from './useOpenStepLink'
import { useShareFeedStep } from './useShareFeedStep'
import { StepNavigation, useStepNavigation } from './useStepNavigation'
import { StepSaving, useStepSaving } from './useStepSaving'

export interface StepActions extends StepSaving, StepNavigation {
  /** Resolves when the share sheet is closed. */
  shareStep: (step: StepDetails) => Promise<void>
  openLink: (url: string) => Promise<void>
}

/** Everything a person can do with a step. The result is stable, so rows that get it can be memoized. */
export const useStepActions = (): StepActions => {
  const stepSaving = useStepSaving()
  const stepNavigation = useStepNavigation()
  const shareStep = useShareFeedStep()
  const openLink = useOpenStepLink()

  return useMemo(
    () => ({ ...stepSaving, ...stepNavigation, shareStep, openLink }),
    [stepSaving, stepNavigation, shareStep, openLink],
  )
}
