import type { StepDetails, StepPage } from '@base/shared-types'
import type { HomeFeedId } from './homeFeeds'
import type { StepChange } from './stepChanges'

export interface HomeFeedState {
  feedId: HomeFeedId
  /** Whether the first page is there */
  status: 'loading' | 'failed' | 'loaded'
  steps: StepDetails[]
  /** Null when there is nothing more to load */
  nextCursor: string | null
  isRefreshing: boolean
  nextPageStatus: 'idle' | 'loading' | 'failed'
}

export const createLoadingFeed = (feedId: HomeFeedId): HomeFeedState => ({
  feedId,
  status: 'loading',
  steps: [],
  nextCursor: null,
  isRefreshing: false,
  nextPageStatus: 'idle',
})

export const isFeedEmpty = (feed: HomeFeedState): boolean =>
  feed.status === 'loaded' && feed.steps.length === 0 && feed.nextCursor === null

export const withFirstPage = (feed: HomeFeedState, page: StepPage): HomeFeedState => ({
  ...createLoadingFeed(feed.feedId),
  status: 'loaded',
  steps: page.steps,
  nextCursor: page.nextCursor,
})

export const withNextPage = (feed: HomeFeedState, page: StepPage): HomeFeedState => {
  const shownStepIds = new Set(feed.steps.map((step) => step.id))
  const newSteps = page.steps.filter((step) => !shownStepIds.has(step.id))

  return {
    ...feed,
    steps: [...feed.steps, ...newSteps],
    nextCursor: page.nextCursor,
    nextPageStatus: 'idle',
  }
}

/** Takes away the person's steps, and the quotes of them in other steps. */
const withoutPerson = (steps: StepDetails[], userId: string, username: string): StepDetails[] =>
  steps
    .filter((step) => step.author.userId !== userId)
    .map((step) => {
      if (step.inspiredBy?.authorUsername !== username) {
        return step
      }

      return { ...step, inspiredBy: null }
    })

export const applyStepChange = (steps: StepDetails[], change: StepChange): StepDetails[] => {
  switch (change.type) {
    case 'deleted':
      return steps.filter((step) => step.id !== change.stepId)
    case 'authorBlocked':
      return withoutPerson(steps, change.userId, change.username)
    case 'updated':
      return steps.map((step) => {
        if (step.id !== change.stepId) {
          return step
        }

        return change.applyChange(step)
      })
  }
}
