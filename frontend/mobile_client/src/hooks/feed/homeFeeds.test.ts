import type { StepStory, StepStoryPage } from '@base/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getNewStories, loadNewStories, MAX_PAGES_PER_LOAD } from './homeFeeds'
import { createStepChangeRecord } from './stepChangeRecord'

const { getForYouStories, getFollowingStories, getCategoryStories } = vi.hoisted(() => ({
  getForYouStories: vi.fn(),
  getFollowingStories: vi.fn(),
  getCategoryStories: vi.fn(),
}))

vi.mock('../../services/FeedService', () => ({
  FeedService: {
    getInstance: () => ({ getForYouStories, getFollowingStories, getCategoryStories }),
  },
}))

const makeStory = (id: string, userId: string, journeyId: string | null) =>
  ({
    id,
    author: { userId },
    journey: journeyId ? { journeyId } : null,
    inspiredBy: null,
    journeySteps: [],
  }) as unknown as StepStory

const makePage = (stories: StepStory[], nextCursor: string | null): StepStoryPage => ({
  stories,
  nextCursor,
})

type HomeFeedPageRequest = Parameters<typeof loadNewStories>[0]

const makeRequest = (request: Partial<HomeFeedPageRequest> = {}): HomeFeedPageRequest => ({
  feedId: 'for-you',
  shownStories: [],
  stepChangeRecord: createStepChangeRecord(),
  isLatestLoad: () => true,
  ...request,
})

describe('getNewStories', () => {
  it('keeps the first story of each journey', () => {
    const stories = [makeStory('1', 'alex', 'a'), makeStory('2', 'alex', 'a')]

    expect(getNewStories(stories, [])).toEqual([stories[0]])
  })

  it('leaves out journeys that are already on screen', () => {
    const shownStories = [makeStory('1', 'alex', 'a')]

    expect(getNewStories([makeStory('2', 'alex', 'a')], shownStories)).toEqual([])
  })

  it('compares steps without a journey by their own id', () => {
    const stories = [makeStory('1', 'alex', null), makeStory('2', 'alex', null)]

    expect(getNewStories(stories, [stories[0]])).toEqual([stories[1]])
  })
})

describe('loadNewStories', () => {
  const shownStories = [makeStory('0', 'alex', 'shown')]

  beforeEach(() => vi.resetAllMocks())

  it('loads the selected feed', async () => {
    const page = makePage([makeStory('1', 'alex', 'a')], 'next')
    getFollowingStories.mockResolvedValue(page)

    await expect(loadNewStories(makeRequest({ feedId: 'following' }))).resolves.toEqual(page)
    expect(getForYouStories).not.toHaveBeenCalled()
  })

  it('loads the steps of one category', async () => {
    const page = makePage([makeStory('1', 'alex', 'a')], 'next')
    getCategoryStories.mockResolvedValue(page)

    await expect(
      loadNewStories(makeRequest({ feedId: 'healing', cursor: 'here' })),
    ).resolves.toEqual(page)
    expect(getCategoryStories).toHaveBeenCalledWith('healing', 'here')
  })

  it('goes on when a page holds nothing new', async () => {
    const story = makeStory('2', 'alex', 'a')
    getForYouStories
      .mockResolvedValueOnce(makePage([makeStory('1', 'alex', 'shown')], 'second'))
      .mockResolvedValueOnce(makePage([story], null))

    await expect(loadNewStories(makeRequest({ shownStories }))).resolves.toEqual(makePage([story], null))
    expect(getForYouStories).toHaveBeenLastCalledWith('second')
  })

  it('stops at the end of the feed', async () => {
    getForYouStories.mockResolvedValue(makePage([makeStory('1', 'alex', 'shown')], null))

    await expect(loadNewStories(makeRequest({ shownStories }))).resolves.toEqual(makePage([], null))
    expect(getForYouStories).toHaveBeenCalledTimes(1)
  })

  it('stops at the page limit and gives the cursor to go on from', async () => {
    getForYouStories.mockImplementation(async (cursor = '0') =>
      makePage([makeStory(cursor, 'alex', 'shown')], String(Number(cursor) + 1)),
    )

    await expect(loadNewStories(makeRequest({ shownStories }))).resolves.toEqual(
      makePage([], String(MAX_PAGES_PER_LOAD)),
    )
    expect(getForYouStories).toHaveBeenCalledTimes(MAX_PAGES_PER_LOAD)
  })

  it('requests no more pages once the load is outdated', async () => {
    getForYouStories.mockResolvedValue(makePage([makeStory('1', 'alex', 'shown')], 'next'))

    await loadNewStories(makeRequest({ shownStories, isLatestLoad: () => false }))

    expect(getForYouStories).toHaveBeenCalledTimes(1)
  })

  it('applies updates, deletes and blocks made while the page was loading', async () => {
    const stepChangeRecord = createStepChangeRecord()
    const stories = [
      makeStory('updated', 'alex', 'a'),
      makeStory('deleted', 'alex', 'b'),
      makeStory('blocked', 'sam', 'c'),
    ]
    getForYouStories.mockImplementation(async () => {
      stepChangeRecord.addChange({
        type: 'updated',
        stepId: 'updated',
        applyChange: (step) => ({ ...step, isLiked: true }),
      })
      stepChangeRecord.addChange({ type: 'deleted', stepId: 'deleted' })
      stepChangeRecord.addChange({ type: 'authorBlocked', userId: 'sam', username: 'sam' })
      return makePage(stories, null)
    })

    const page = await loadNewStories(makeRequest({ stepChangeRecord }))

    expect(page.stories).toHaveLength(1)
    expect(page.stories[0]).toMatchObject({ id: 'updated', isLiked: true })
  })
})
