import type { StepWithOutcome } from '@base/shared-types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { englishI18n } from '../../../test_support/englishI18n'
import { getLastStepCaption } from './getLastStepCaption'

const NOW = new Date(2026, 4, 20, 12)

const getCaptionOfStep = (happenedAt: Date, createdAt = happenedAt) =>
  getLastStepCaption({ lastStep: { happenedAt, createdAt } as StepWithOutcome }, englishI18n.t, 'en')

describe('getLastStepCaption', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('tells the time as the step itself does', () => {
    expect(getCaptionOfStep(NOW)).toBe('Last step: Just now')
    expect(getCaptionOfStep(new Date(2026, 4, 20, 10))).toBe('Last step: 2h ago')
    expect(getCaptionOfStep(new Date(2026, 4, 14, 23))).toBe('Last step: 5d ago')
  })

  it('gives the date once a week has passed', () => {
    expect(getCaptionOfStep(new Date(2026, 4, 6, 12))).toBe('Last step: May 6, 2026')
  })

  it('gives the day that the author picked', () => {
    expect(getCaptionOfStep(new Date(2026, 4, 19, 12), NOW)).toBe('Last step: May 19, 2026')
  })

  it('says that a journey has no steps', () => {
    expect(getLastStepCaption({ lastStep: null }, englishI18n.t, 'en')).toBe('No steps yet')
  })
})
