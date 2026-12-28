import type { StepDetails } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { getRelatedStepListItem } from './relatedStepListItems'

const step = {
  id: 'step-1',
  author: { userId: 'taylor', username: 'taylorm', displayName: 'Taylor Morgan' },
  content: 'I ran again today.',
  happenedAt: new Date('2025-04-19'),
  createdAt: new Date('2025-05-01'),
} as StepDetails

describe('getRelatedStepListItem', () => {
  it('shows who wrote the step, the day it happened and how it starts', () => {
    expect(getRelatedStepListItem(step)).toEqual({
      stepId: 'step-1',
      personName: 'Taylor Morgan',
      avatarUrl: undefined,
      date: new Date('2025-04-19'),
      excerpt: 'I ran again today.',
    })
  })

  it('puts the words of several lines on one', () => {
    expect(getRelatedStepListItem({ ...step, content: ' One\n\ntwo ' }).excerpt).toBe('One two')
  })
})
