import type { StepDetails, StepPage } from '@base/shared-types'
import type { StepChange } from '../feed/stepChanges'
import type { MoreStepsStatus } from '../discover/useCategorySteps'
import { applyStepChange } from './stepFeedPages'

export interface LoadedStepFeed {
  status: 'loaded'
  /** As it was loaded. Tells whether a next page still belongs to this list. */
  firstPage: StepPage
  /** With the pages after it, and the changes made since */
  steps: StepDetails[]
  nextCursor: string | null
  moreStepsStatus: MoreStepsStatus
}

export type StepFeedState = { status: 'loading' } | { status: 'failed' } | LoadedStepFeed

interface StepFeedView {
  /** What stands below the header. `stopped`: nothing to show yet, and loading on failed. */
  content: 'loading' | 'failed' | 'empty' | 'stopped' | 'steps'
  /** Without the steps that are hidden */
  steps: StepDetails[]
}

export const createLoadedFeed = (firstPage: StepPage): LoadedStepFeed => ({
  status: 'loaded',
  firstPage,
  steps: firstPage.steps,
  nextCursor: firstPage.nextCursor,
  moreStepsStatus: 'idle',
})

/** Changes the list that `firstPage` started, and leaves one that replaced it as it is. */
export const changeListOf = (
  state: StepFeedState,
  firstPage: StepPage,
  change: (feed: LoadedStepFeed) => LoadedStepFeed,
): StepFeedState => {
  if (state.status !== 'loaded' || state.firstPage !== firstPage) {
    return state
  }

  return change(state)
}

export const withNextPage = (feed: LoadedStepFeed, nextPage: StepPage): LoadedStepFeed => ({
  ...feed,
  steps: [...feed.steps, ...nextPage.steps],
  nextCursor: nextPage.nextCursor,
  moreStepsStatus: 'idle',
})

export const withStepChange = (state: StepFeedState, change: StepChange): StepFeedState => {
  if (state.status !== 'loaded') {
    return state
  }

  return { ...state, steps: applyStepChange(state.steps, change) }
}

const isPublic = ({ isPrivate, journey }: StepDetails): boolean => !isPrivate && !journey?.isPrivate

export const getStepFeedView = (
  state: StepFeedState,
  blockedUserIds: ReadonlySet<string>,
): StepFeedView => {
  if (state.status !== 'loaded') {
    return { content: state.status, steps: [] }
  }

  const steps = state.steps.filter(
    (step) => isPublic(step) && !blockedUserIds.has(step.author.userId),
  )

  if (steps.length > 0) {
    return { content: 'steps', steps }
  }

  if (!state.nextCursor) {
    return { content: 'empty', steps }
  }

  return { content: state.moreStepsStatus === 'failed' ? 'stopped' : 'loading', steps }
}

/** Whether every loaded step is hidden while there are more. After a failure the person decides. */
export const isNextPageNeeded = (state: StepFeedState, { content }: StepFeedView): boolean =>
  state.status === 'loaded' && state.moreStepsStatus === 'idle' && content === 'loading'
