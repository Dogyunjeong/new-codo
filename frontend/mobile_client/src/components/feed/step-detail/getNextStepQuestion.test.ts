import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { englishI18n } from '../../../../test_support/englishI18n'
import { getNextStepQuestion } from './getNextStepQuestion'

const { t } = englishI18n

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2025, 5, 20, 12))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('getNextStepQuestion', () => {
  it('asks what happened next within two weeks', () => {
    expect(getNextStepQuestion(new Date(2025, 5, 7), t)).toBe('What happened next?')
  })

  it('asks what happened since after two weeks', () => {
    expect(getNextStepQuestion(new Date(2025, 5, 6), t)).toBe('What happened since?')
  })
})
