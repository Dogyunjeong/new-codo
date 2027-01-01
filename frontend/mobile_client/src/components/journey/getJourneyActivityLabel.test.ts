import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
import { getJourneyActivityLabel } from './getJourneyActivityLabel'

const translateToKey = ((key: string) => key) as unknown as TFunction

describe('getJourneyActivityLabel', () => {
  it('names the activity of a journey with steps', () => {
    expect(getJourneyActivityLabel({ activity: 'ongoing', stepsCount: 2 }, translateToKey)).toBe(
      'common.cards.journeyActivity.ongoing'
    )
  })

  it('has no label for a journey without steps', () => {
    expect(
      getJourneyActivityLabel({ activity: 'active', stepsCount: 0 }, translateToKey)
    ).toBeUndefined()
  })
})
