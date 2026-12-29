import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
import { getCategoryAndTime } from './getCategoryAndTime'

const translateToKey = ((key: string) => key) as unknown as TFunction

const LONG_AGO = new Date(2020, 3, 19, 12)

const journey = { journeyId: 'j1', title: 'Back to running', category: 'health', stepsCount: 3, lastStepAt: null, isPrivate: false } as const

describe('getCategoryAndTime', () => {
  it('names the category of the journey before the time', () => {
    expect(getCategoryAndTime({ journey, createdAt: new Date(), happenedAt: LONG_AGO }, translateToKey, 'en')).toEqual([
      'common.categories.health',
      'common.time.justNow',
    ])
  })

  it('has the day a back-dated step happened when asked for it', () => {
    const step = { journey, createdAt: new Date(), happenedAt: LONG_AGO }

    expect(getCategoryAndTime(step, translateToKey, 'en', 'happened')).toEqual([
      'common.categories.health',
      'April 19, 2020',
    ])
  })

  it('has only the time for a step outside a journey', () => {
    expect(
      getCategoryAndTime({ journey: null, createdAt: new Date(), happenedAt: LONG_AGO }, translateToKey, 'en')
    ).toEqual(['common.time.justNow'])
  })
})
