import type { AuthorDetails, StepExcerpt, StepStory } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { applyStoryChange, applyStoryChangeToAll } from './storyChanges'

const makeAuthor = (userId: string) => ({ userId, username: userId }) as AuthorDetails

const makeExcerpt = (stepId: string) => ({ stepId }) as StepExcerpt

const makeStory = (values: Partial<StepStory>) =>
  ({
    id: 'step',
    author: makeAuthor('alex'),
    inspiredBy: null,
    journeySteps: [],
    ...values,
  }) as StepStory

describe('applyStoryChange', () => {
  it('updates only the step that changed', () => {
    const story = makeStory({ likesCount: 1 })
    const applyChange = <Step extends { likesCount: number }>(step: Step) => ({
      ...step,
      likesCount: 2,
    })

    expect(applyStoryChange(story, { type: 'updated', stepId: 'step', applyChange })?.likesCount).toBe(2)
    expect(applyStoryChange(story, { type: 'updated', stepId: 'other', applyChange })).toBe(story)
  })

  it('takes the story away when its step was deleted', () => {
    expect(applyStoryChange(makeStory({}), { type: 'deleted', stepId: 'step' })).toBeNull()
  })

  it('takes away the tile of a deleted earlier step', () => {
    const story = makeStory({ journeySteps: [makeExcerpt('first'), makeExcerpt('second')] })

    expect(applyStoryChange(story, { type: 'deleted', stepId: 'first' })?.journeySteps).toEqual([
      makeExcerpt('second'),
    ])
  })

  it('no longer quotes a deleted step', () => {
    const inspiredBy = { stepId: 'quoted', authorUsername: 'sam' } as StepStory['inspiredBy']
    const story = makeStory({ inspiredBy })

    expect(applyStoryChange(story, { type: 'deleted', stepId: 'quoted' })?.inspiredBy).toBeNull()
    expect(applyStoryChange(story, { type: 'deleted', stepId: 'other' })?.inspiredBy).toBe(inspiredBy)
  })

  it('takes away the stories of a blocked person', () => {
    const change = { type: 'authorBlocked', userId: 'alex', username: 'alex' } as const

    expect(applyStoryChange(makeStory({}), change)).toBeNull()
  })

  it('takes the quote of a blocked person out of the stories of others', () => {
    const story = makeStory({
      inspiredBy: { stepId: 'x', authorUsername: 'sam' } as StepStory['inspiredBy'],
    })
    const change = { type: 'authorBlocked', userId: 'sam', username: 'sam' } as const

    expect(applyStoryChange(story, change)?.inspiredBy).toBeNull()
  })
})

describe('applyStoryChangeToAll', () => {
  it('leaves out the stories the change took away', () => {
    const stories = [makeStory({ id: 'a' }), makeStory({ id: 'b' })]

    expect(applyStoryChangeToAll(stories, { type: 'deleted', stepId: 'a' })).toEqual([stories[1]])
  })
})
