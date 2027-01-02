import { describe, expect, it } from 'vitest'
import { findPartnerAppSource } from './findPartnerAppSource'

describe('findPartnerAppSource', () => {
  it('finds a partner app', () => {
    expect(findPartnerAppSource('woojoolearn')).toBe('woojoolearn')
  })

  it.each([undefined, '', 'unknown', 'Woojoolearn', 'constructor', '__proto__'])(
    'finds nothing for %s',
    (sourceParam) => {
      expect(findPartnerAppSource(sourceParam)).toBeUndefined()
    },
  )
})
