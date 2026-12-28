import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
import { getCategoryAndTime } from './getCategoryAndTime'

const translateToKey = ((key: string) => key) as unknown as TFunction

const journey = { journeyId: 'j1', title: 'Back to running', category: 'health', stepsCount: 3, lastStepAt: null, isPrivate: false } as const

describe('getCategoryAndTime', () => {
  it('names the category of the journey before the time', () => {
    expect(getCategoryAndTime({ journey, createdAt: new Date() }, translateToKey, 'en')).toEqual([
      'common.categories.health',
      'common.time.justNow',
    ])
  })

  it('has only the time for a step outside a journey', () => {
    expect(
      getCategoryAndTime({ journey: null, createdAt: new Date() }, translateToKey, 'en')
    ).toEqual(['common.time.justNow'])
  })
})
