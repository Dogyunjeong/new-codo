import type { StepStory } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import {
  createLoadingFeed,
  hasEarlierStepToShow,
  isFeedEmpty,
  isNextPageNeeded,
  withFirstPage,
  withNextPage,
} from './homeFeedState'

const makeStory = (id: string) => ({ id }) as StepStory

describe('withFirstPage', () => {
  it('replaces what was there', () => {
    const feed = { ...createLoadingFeed('following'), stories: [makeStory('old')], isRefreshing: true }

    expect(withFirstPage(feed, { stories: [makeStory('new')], nextCursor: 'next' })).toEqual({
      feedId: 'following',
      status: 'loaded',
      stories: [makeStory('new')],
      nextCursor: 'next',
      isRefreshing: false,
      nextPageStatus: 'idle',
    })
  })
})

describe('withNextPage', () => {
  it('adds the stories below the ones on screen', () => {
    const feed = withFirstPage(createLoadingFeed('for-you'), {
      stories: [makeStory('1')],
      nextCursor: 'next',
    })
    const longerFeed = withNextPage(
      { ...feed, nextPageStatus: 'loading' },
      { stories: [makeStory('2')], nextCursor: null },
    )

    expect(longerFeed.stories).toEqual([makeStory('1'), makeStory('2')])
    expect(longerFeed.nextCursor).toBeNull()
    expect(longerFeed.nextPageStatus).toBe('idle')
  })
})

describe('a page without stories', () => {
  const loadingFeed = createLoadingFeed('for-you')

  it('waits for the reader when there is more to load', () => {
    const emptyPage = { stories: [], nextCursor: 'next' }

    expect(withFirstPage(loadingFeed, emptyPage)).toMatchObject({
      nextCursor: 'next',
      nextPageStatus: 'paused',
    })
    expect(withNextPage(loadingFeed, emptyPage)).toMatchObject({
      nextCursor: 'next',
      nextPageStatus: 'paused',
    })
  })

  it('is the end of the feed when nothing is left to load', () => {
    const lastPage = { stories: [], nextCursor: null }

    expect(withFirstPage(loadingFeed, lastPage).nextPageStatus).toBe('idle')
    expect(withNextPage(loadingFeed, lastPage).nextPageStatus).toBe('idle')
  })
})

describe('isNextPageNeeded', () => {
  const makeFeed = (storiesCount: number, nextCursor: string | null) =>
    withFirstPage(createLoadingFeed('following'), {
      stories: Array.from({ length: storiesCount }, (_, index) => makeStory(String(index))),
      nextCursor,
    })

  it('goes on while the stories may not fill the screen', () => {
    expect(isNextPageNeeded(makeFeed(1, 'next'))).toBe(true)
    expect(isNextPageNeeded(makeFeed(4, 'next'))).toBe(true)
    expect(isNextPageNeeded(makeFeed(5, 'next'))).toBe(false)
  })

  it('goes on when every loaded story was taken away', () => {
    expect(isNextPageNeeded({ ...makeFeed(1, 'next'), stories: [] })).toBe(true)
  })

  it('stops at the end of the feed', () => {
    expect(isNextPageNeeded(makeFeed(1, null))).toBe(false)
  })

  it('waits while a page loads, and for the reader after a pause or a failure', () => {
    const feed = makeFeed(1, 'next')

    expect(isNextPageNeeded({ ...feed, nextPageStatus: 'loading' })).toBe(false)
    expect(isNextPageNeeded({ ...feed, nextPageStatus: 'paused' })).toBe(false)
    expect(isNextPageNeeded({ ...feed, nextPageStatus: 'failed' })).toBe(false)
  })
})

describe('isFeedEmpty', () => {
  it('is empty only once everything has loaded', () => {
    const loadingFeed = createLoadingFeed('for-you')

    expect(isFeedEmpty(loadingFeed)).toBe(false)
    expect(isFeedEmpty(withFirstPage(loadingFeed, { stories: [], nextCursor: 'next' }))).toBe(false)
    expect(isFeedEmpty(withFirstPage(loadingFeed, { stories: [], nextCursor: null }))).toBe(true)
  })
})

describe('hasEarlierStepToShow', () => {
  const stories = [
    { id: 'newest', journeySteps: [{ stepId: 'before' }] },
    { id: 'only', journeySteps: [] },
  ] as unknown as StepStory[]

  it('is true only for a card whose journey has earlier steps', () => {
    expect(hasEarlierStepToShow(stories, 'newest')).toBe(true)
    expect(hasEarlierStepToShow(stories, 'only')).toBe(false)
    expect(hasEarlierStepToShow(stories, 'before')).toBe(false)
  })
})
