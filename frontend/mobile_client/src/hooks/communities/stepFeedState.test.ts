import type { StepDetails } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import type { StepChange } from '../feed/stepChanges'
import { withPrivacy } from '../feed/stepValues'
import {
  changeListOf,
  createLoadedFeed,
  getStepFeedView,
  isNextPageNeeded,
  StepFeedState,
  withNextPage,
  withStepChange,
} from './stepFeedState'

const createStep = (id: string, values: Partial<StepDetails> = {}) =>
  ({ id, isPrivate: false, journey: null, author: { userId: id }, ...values }) as StepDetails

const NOBODY: ReadonlySet<string> = new Set()
const everyoneHidden = new Set(['a', 'b'])
const firstPage = { steps: [createStep('a'), createStep('b')], nextCursor: 'second' }

const getResult = (state: StepFeedState, blockedUserIds = NOBODY) => {
  const view = getStepFeedView(state, blockedUserIds)

  return {
    content: view.content,
    stepIds: view.steps.map((step) => step.id),
    isLoadingOn: isNextPageNeeded(state, view),
  }
}

const changePrivacy = (isPrivate: boolean): StepChange => ({
  type: 'updated',
  stepId: 'a',
  applyChange: (step) => withPrivacy(step, isPrivate),
})

describe('getStepFeedView', () => {
  it('hides a step that became private, until its save fails', () => {
    const withPrivateStep = withStepChange(createLoadedFeed(firstPage), changePrivacy(true))

    expect(getResult(withPrivateStep).stepIds).toEqual(['b'])
    expect(getResult(withStepChange(withPrivateStep, changePrivacy(false))).stepIds).toEqual([
      'a',
      'b',
    ])
  })

  it('hides the steps of a private journey', () => {
    const journey = { isPrivate: true } as StepDetails['journey']
    const feed = createLoadedFeed({ steps: [createStep('a', { journey })], nextCursor: null })

    expect(getResult(feed)).toEqual({ content: 'empty', stepIds: [], isLoadingOn: false })
  })

  it('loads on when every loaded step is hidden', () => {
    expect(getResult(createLoadedFeed(firstPage), everyoneHidden)).toEqual({
      content: 'loading',
      stepIds: [],
      isLoadingOn: true,
    })
  })

  it('asks for the next page only once', () => {
    const feed: StepFeedState = { ...createLoadedFeed(firstPage), moreStepsStatus: 'loading' }

    expect(getResult(feed, everyoneHidden)).toMatchObject({
      content: 'loading',
      isLoadingOn: false,
    })
  })

  it('stops after a failure', () => {
    const feed: StepFeedState = { ...createLoadedFeed(firstPage), moreStepsStatus: 'failed' }

    expect(getResult(feed, everyoneHidden)).toMatchObject({
      content: 'stopped',
      isLoadingOn: false,
    })
  })

  it('is empty when everything is hidden and there is no more', () => {
    const feed = createLoadedFeed({ ...firstPage, nextCursor: null })

    expect(getResult(feed, everyoneHidden)).toMatchObject({ content: 'empty', isLoadingOn: false })
  })

  it('does not load on by itself below steps that show', () => {
    expect(getResult(createLoadedFeed(firstPage))).toMatchObject({
      content: 'steps',
      isLoadingOn: false,
    })
  })
})

describe('a next page', () => {
  const nextPage = { steps: [createStep('c')], nextCursor: null }

  it('keeps the changes made to the listed steps while it loaded', () => {
    const changedFeed = withStepChange(createLoadedFeed(firstPage), { type: 'deleted', stepId: 'a' })
    const feed = changeListOf(changedFeed, firstPage, (list) => withNextPage(list, nextPage))

    expect(getResult(feed)).toMatchObject({ content: 'steps', stepIds: ['b', 'c'] })
  })

  it('is dropped when the list was loaded again', () => {
    const refreshedFeed = createLoadedFeed({ ...firstPage })

    expect(changeListOf(refreshedFeed, firstPage, (list) => withNextPage(list, nextPage))).toBe(
      refreshedFeed,
    )
  })
})
