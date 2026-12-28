import type { StepDetails } from '@base/shared-types'
import { useCallback, useRef } from 'react'
import { View } from 'react-native'
import { testIds } from '../../constants/testIds'
import type { HomeFeedState } from './homeFeedState'
import { FocusTarget, moveFocusAfterModal } from './moveFocusAfterModal'

/** The first step by someone else after the blocked person's step, or else the last one before it. */
const findNearestStepOfOthers = (
  steps: StepDetails[],
  blockedStep: StepDetails,
): StepDetails | undefined => {
  const blockedIndex = steps.findIndex((step) => step.id === blockedStep.id)
  const isByOther = (step: StepDetails) => step.author.userId !== blockedStep.author.userId

  return (
    steps.slice(blockedIndex + 1).find(isByOther) ?? steps.slice(0, blockedIndex).findLast(isByOther)
  )
}

/**
 * A block takes away the card whose menu was open, and the focus with it. This
 * moves it to the next card, or to the feed's tab when no card is left.
 */
export const useFocusAfterBlock = (feed: HomeFeedState, menuStep: StepDetails | null) => {
  const stepViews = useRef(new Map<string, View>())
  const feedTabsRef = useRef<View>(null)

  const setStepView = useCallback((stepId: string, view: View | null) => {
    if (!view) {
      stepViews.current.delete(stepId)
      return
    }

    stepViews.current.set(stepId, view)
  }, [])

  const nextStep = menuStep ? findNearestStepOfOthers(feed.stories, menuStep) : undefined

  const moveFocusToNextStep = () => {
    const feedTab: FocusTarget = {
      testID: testIds.feed.tab(feed.feedId),
      getView: () => feedTabsRef.current,
    }

    if (!nextStep) {
      moveFocusAfterModal([feedTab])
      return
    }

    moveFocusAfterModal([
      {
        testID: testIds.feed.moreButton(nextStep.id),
        getView: () => stepViews.current.get(nextStep.id) ?? null,
      },
      feedTab,
    ])
  }

  return { feedTabsRef, setStepView, moveFocusToNextStep }
}
