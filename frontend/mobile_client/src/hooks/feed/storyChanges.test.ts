import type { AuthorDetails, StepExcerpt, StepStory } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { applyStoryChange, applyStoryChangeToAll } from './storyChanges'

const makeAuthor = (userId: string) => ({ userId, username: userId }) as AuthorDetails

const makeExcerpt = (stepId: string, authorId: string) =>
  ({ stepId, author: makeAuthor(authorId) }) as StepExcerpt

const makeStory = (values: Partial<StepStory>) =>
  ({
    id: 'step',
    author: makeAuthor('alex'),
    inspiredBy: null,
    previousStep: null,
    outcome: { people: [], peopleCount: 0, latestStep: null },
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

  it('takes a deleted previous step off the line', () => {
    const story = makeStory({ previousStep: makeExcerpt('before', 'alex') })

    expect(applyStoryChange(story, { type: 'deleted', stepId: 'before' })?.previousStep).toBeNull()
  })

  it('no longer quotes a deleted step', () => {
    const inspiredBy = { stepId: 'quoted', authorUsername: 'sam' } as StepStory['inspiredBy']
    const story = makeStory({ inspiredBy })

    expect(applyStoryChange(story, { type: 'deleted', stepId: 'quoted' })?.inspiredBy).toBeNull()
    expect(applyStoryChange(story, { type: 'deleted', stepId: 'other' })?.inspiredBy).toBe(inspiredBy)
  })

  it('no longer counts the person whose related step was deleted', () => {
    const story = makeStory({
      outcome: {
        people: [makeAuthor('sam'), makeAuthor('priya')],
        peopleCount: 5,
        latestStep: makeExcerpt('related', 'sam'),
      },
    })

    expect(applyStoryChange(story, { type: 'deleted', stepId: 'related' })?.outcome).toEqual({
      people: [makeAuthor('priya')],
      peopleCount: 4,
      latestStep: null,
    })
  })

  it('takes away the stories of a blocked person', () => {
    const change = { type: 'authorBlocked', userId: 'alex', username: 'alex' } as const

    expect(applyStoryChange(makeStory({}), change)).toBeNull()
  })

  it('takes a blocked person out of the stories of others', () => {
    const story = makeStory({
      inspiredBy: { stepId: 'x', authorUsername: 'sam' } as StepStory['inspiredBy'],
      outcome: {
        people: [makeAuthor('sam'), makeAuthor('priya')],
        peopleCount: 2,
        latestStep: makeExcerpt('related', 'sam'),
      },
    })
    const changedStory = applyStoryChange(story, {
      type: 'authorBlocked',
      userId: 'sam',
      username: 'sam',
    })

    expect(changedStory?.inspiredBy).toBeNull()
    expect(changedStory?.outcome).toEqual({
      people: [makeAuthor('priya')],
      peopleCount: 1,
      latestStep: null,
    })
  })

  it('leaves the people alone when the blocked person is not among them', () => {
    const outcome = {
      people: [makeAuthor('priya')],
      peopleCount: 1,
      latestStep: makeExcerpt('related', 'priya'),
    }
    const changedStory = applyStoryChange(makeStory({ outcome }), {
      type: 'authorBlocked',
      userId: 'sam',
      username: 'sam',
    })

    expect(changedStory?.outcome).toEqual(outcome)
  })

  it('takes away the latest step of a blocked person who is not among the shown people', () => {
    const outcome = {
      people: [makeAuthor('priya')],
      peopleCount: 5,
      latestStep: makeExcerpt('related', 'sam'),
    }
    const changedStory = applyStoryChange(makeStory({ outcome }), {
      type: 'authorBlocked',
      userId: 'sam',
      username: 'sam',
    })

    expect(changedStory?.outcome).toEqual({ ...outcome, latestStep: null })
  })
})

describe('applyStoryChangeToAll', () => {
  it('leaves out the stories the change took away', () => {
    const stories = [makeStory({ id: 'a' }), makeStory({ id: 'b' })]

    expect(applyStoryChangeToAll(stories, { type: 'deleted', stepId: 'a' })).toEqual([stories[1]])
  })
})
