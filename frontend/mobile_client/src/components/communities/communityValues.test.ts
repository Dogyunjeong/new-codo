import { describe, expect, it } from 'vitest'
import { findCommunityId, getCommunityApps } from './communityValues'

describe('findCommunityId', () => {
  it('finds a community', () => {
    expect(findCommunityId('game')).toBe('game')
  })

  it.each(['constructor', '__proto__', '', 'Game', undefined])('knows no community %j', (id) => {
    expect(findCommunityId(id)).toBeUndefined()
  })
})

describe('getCommunityApps', () => {
  it('lists only the apps of the community', () => {
    expect(getCommunityApps('language-learning')).toEqual(['woojoolearn'])
    expect(getCommunityApps('game')).toEqual([])
  })
})
