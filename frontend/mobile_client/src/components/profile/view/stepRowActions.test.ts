import { describe, expect, it, vi } from 'vitest'
import { getStepRowActions, type StepRowActions } from './stepRowActions'

const allActions: StepRowActions = {
  onStepPress: vi.fn(),
  onJourneyPress: vi.fn(),
  onAuthorPress: vi.fn(),
  onLinkPress: vi.fn(),
  onRelatePress: vi.fn(),
  onLikePress: vi.fn(),
  onSavePress: vi.fn(),
  onSharePress: vi.fn(),
  onMorePress: vi.fn(),
}

describe('what can be pressed on a step in a profile', () => {
  it('leaves only the count of the heart on an own step', () => {
    expect(getStepRowActions(allActions, true)).toEqual({ ...allActions, onLikePress: undefined })
  })

  it('lets the heart be pressed on a step of someone else', () => {
    expect(getStepRowActions(allActions, false)).toEqual(allActions)
  })
})
