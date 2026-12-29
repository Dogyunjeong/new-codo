import { describe, expect, it } from 'vitest'
import { i18next } from '../../../i18n'
import { formatCount } from './formatCount'

describe('formatCount', () => {
  it.each([
    [0, '0'],
    [1_204, '1,204'],
    [12_430, '12.4K'],
    [999_990, '999.9K'],
    [1_000_043, '1M'],
  ])('writes %i as %s', (count, expected) => {
    expect(formatCount(count, i18next.t, 'en')).toBe(expected)
  })
})
