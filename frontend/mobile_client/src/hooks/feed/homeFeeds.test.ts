import type { StepStory, StepStoryPage } from '@base/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getNewStoriesOfOthers, loadStoriesOfOthers, MAX_PAGES_PER_LOAD } from './homeFeeds'
import { createStepChangeRecord } from './stepChangeRecord'

const { getForYouStories, getFollowingStories } = vi.hoisted(() => ({
  getForYouStories: vi.fn(),
  getFollowingStories: vi.fn(),
}))

vi.mock('../../services/FeedService', () => ({
  FeedService: { getInstance: () => ({ getForYouStories, getFollowingStories }) },
}))

const makeStory = (id: string, userId: string, journeyId: string | null) =>
  ({
    id,
    author: { userId },
    journey: journeyId ? { journeyId } : null,
    inspiredBy: null,
    previousStep: null,
    outcome: { people: [], peopleCount: 0, latestStep: null },
  }) as unknown as StepStory

const makePage = (stories: StepStory[], nextCursor: string | null): StepStoryPage => ({
  stories,
  nextCursor,
})

type HomeFeedPageRequest = Parameters<typeof loadStoriesOfOthers>[0]

const makeRequest = (request: Partial<HomeFeedPageRequest> = {}): HomeFeedPageRequest => ({
  feedId: 'for-you',
  shownStories: [],
  currentUserId: 'me',
  stepChangeRecord: createStepChangeRecord(),
  isLatestLoad: () => true,
  ...request,
})

describe('getNewStoriesOfOthers', () => {
  it("leaves out the reader's own steps", () => {
    const stories = [makeStory('mine', 'me', 'a'), makeStory('theirs', 'alex', 'b')]

    expect(getNewStoriesOfOthers(stories, [], 'me')).toEqual([stories[1]])
  })

  it('keeps the first story of each journey', () => {
    const stories = [makeStory('1', 'alex', 'a'), makeStory('2', 'alex', 'a')]

    expect(getNewStoriesOfOthers(stories, [], 'me')).toEqual([stories[0]])
  })

  it('leaves out journeys that are already on screen', () => {
    const shownStories = [makeStory('1', 'alex', 'a')]

    expect(getNewStoriesOfOthers([makeStory('2', 'alex', 'a')], shownStories, 'me')).toEqual([])
  })

  it('compares steps without a journey by their own id', () => {
    const stories = [makeStory('1', 'alex', null), makeStory('2', 'alex', null)]

    expect(getNewStoriesOfOthers(stories, [stories[0]], 'me')).toEqual([stories[1]])
  })
})

describe('loadStoriesOfOthers', () => {
  beforeEach(() => vi.resetAllMocks())

  it('loads the selected feed', async () => {
    const page = makePage([makeStory('1', 'alex', 'a')], 'next')
    getFollowingStories.mockResolvedValue(page)

    await expect(loadStoriesOfOthers(makeRequest({ feedId: 'following' }))).resolves.toEqual(page)
    expect(getForYouStories).not.toHaveBeenCalled()
  })

  it('goes on when a page holds nothing new', async () => {
    const story = makeStory('2', 'alex', 'a')
    getForYouStories
      .mockResolvedValueOnce(makePage([makeStory('1', 'me', 'mine')], 'second'))
      .mockResolvedValueOnce(makePage([story], null))

    await expect(loadStoriesOfOthers(makeRequest())).resolves.toEqual(makePage([story], null))
    expect(getForYouStories).toHaveBeenLastCalledWith('second')
  })

  it('stops at the end of the feed', async () => {
    getForYouStories.mockResolvedValue(makePage([makeStory('1', 'me', 'mine')], null))

    await expect(loadStoriesOfOthers(makeRequest())).resolves.toEqual(makePage([], null))
    expect(getForYouStories).toHaveBeenCalledTimes(1)
  })

  it('stops at the page limit and gives the cursor to go on from', async () => {
    getForYouStories.mockImplementation(async (cursor = '0') =>
      makePage([makeStory(cursor, 'me', 'mine')], String(Number(cursor) + 1)),
    )

    await expect(loadStoriesOfOthers(makeRequest())).resolves.toEqual(
      makePage([], String(MAX_PAGES_PER_LOAD)),
    )
    expect(getForYouStories).toHaveBeenCalledTimes(MAX_PAGES_PER_LOAD)
  })

  it('requests no more pages once the load is outdated', async () => {
    getForYouStories.mockResolvedValue(makePage([makeStory('1', 'me', 'mine')], 'next'))

    await loadStoriesOfOthers(makeRequest({ isLatestLoad: () => false }))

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

    const page = await loadStoriesOfOthers(makeRequest({ stepChangeRecord }))

    expect(page.stories).toHaveLength(1)
    expect(page.stories[0]).toMatchObject({ id: 'updated', isLiked: true })
  })
})
