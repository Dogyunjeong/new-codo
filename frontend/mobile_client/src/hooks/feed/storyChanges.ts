import type { StepStory } from '@base/shared-types'
import type { StepChange } from './stepChanges'
import { withoutQuoteOf } from './stepValues'

const withoutDeletedStep = (story: StepStory, stepId: string): StepStory | null => {
  if (story.id === stepId) {
    return null
  }

  return {
    ...story,
    inspiredBy: story.inspiredBy?.stepId === stepId ? null : story.inspiredBy,
    journeySteps: story.journeySteps.filter((journeyStep) => journeyStep.stepId !== stepId),
  }
}

const withoutBlockedPerson = (
  story: StepStory,
  userId: string,
  username: string,
): StepStory | null => {
  if (story.author.userId === userId) {
    return null
  }

  return withoutQuoteOf(story, username)
}

/** The story after a change somewhere in the app. Null when the change took it away. */
export const applyStoryChange = (story: StepStory, change: StepChange): StepStory | null => {
  switch (change.type) {
    case 'updated':
      return story.id === change.stepId ? change.applyChange(story) : story
    case 'deleted':
      return withoutDeletedStep(story, change.stepId)
    case 'authorBlocked':
      return withoutBlockedPerson(story, change.userId, change.username)
  }
}

export const applyStoryChangeToAll = (stories: StepStory[], change: StepChange): StepStory[] =>
  stories.flatMap((story) => applyStoryChange(story, change) ?? [])
