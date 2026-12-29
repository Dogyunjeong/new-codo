import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
import { getCounterAnnouncement } from './getCounterAnnouncement'

const t = ((_key: string, { used, maxLength }: { used: number; maxLength: number }) =>
  `${used} of ${maxLength}`) as unknown as TFunction

describe('getCounterAnnouncement', () => {
  it('says nothing while there is plenty of room', () => {
    expect(getCounterAnnouncement(449, 500, t)).toBeNull()
  })

  it('counts the last 50 characters', () => {
    expect(getCounterAnnouncement(450, 500, t)).toBe('450 of 500')
  })
})
