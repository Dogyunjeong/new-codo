import { describe, expect, it } from 'vitest'
import { getJourneyChange, isStepSavedPrivately } from './stepPrivacy'

const privateJourney = { isPrivate: true }
const publicJourney = { isPrivate: false }

describe('isStepSavedPrivately', () => {
  it.each([
    ['an open step in a private journey', false, privateJourney, true],
    ['a private step in a public journey', true, publicJourney, true],
    ['an open step in a public journey', false, publicJourney, false],
    ['a private step without a journey yet', true, null, true],
    ['an open step without a journey yet', false, null, false],
  ])('%s', (_, isStepPrivate, journey, expected) => {
    expect(isStepSavedPrivately(isStepPrivate, journey)).toBe(expected)
  })
})

describe('getJourneyChange', () => {
  it('keeps what was written in a private journey private', () => {
    expect(getJourneyChange('next', privateJourney, true)).toEqual({
      journeyId: 'next',
      isPrivate: true,
    })
  })

  it.each([
    ['nothing is written yet', privateJourney, false],
    ['the journey left is public', publicJourney, true],
    ['no journey was chosen', null, true],
  ])('leaves the audience alone when %s', (_, leftJourney, hasContent) => {
    expect(getJourneyChange('next', leftJourney, hasContent)).toEqual({ journeyId: 'next' })
  })
})
