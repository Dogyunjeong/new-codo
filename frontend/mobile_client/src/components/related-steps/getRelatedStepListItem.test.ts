import type { StepDetails } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { getRelatedStepListItem } from './getRelatedStepListItem'

const step = {
  id: 'step-1',
  author: { userId: 'taylor', username: 'taylorm', displayName: 'Taylor Morgan' },
  content: 'I ran again today.',
  happenedAt: new Date('2025-04-19'),
  createdAt: new Date('2025-05-01'),
  source: 'woojoolearn',
} as StepDetails

describe('getRelatedStepListItem', () => {
  it('shows who wrote the step, the day it happened and how it starts', () => {
    expect(getRelatedStepListItem(step, 'I ran again')).toEqual({
      stepId: 'step-1',
      personName: 'Taylor Morgan',
      avatarUrl: undefined,
      date: new Date('2025-04-19'),
      source: 'woojoolearn',
      excerpt: 'I ran again',
    })
  })

  it('uses the username of someone without a name', () => {
    const namelessStep = { ...step, author: { ...step.author, displayName: '' } }

    expect(getRelatedStepListItem(namelessStep, '').personName).toBe('taylorm')
  })
})
