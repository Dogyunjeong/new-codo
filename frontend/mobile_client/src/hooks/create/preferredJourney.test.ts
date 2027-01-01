import type { JourneySummary } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { findPreferredJourney, keepJourneyIds } from './preferredJourney'

const journeys = ['newest', 'older', 'oldest'].map((id) => ({ id }) as JourneySummary)

describe('findPreferredJourney', () => {
  it('takes the most preferred journey that still exists', () => {
    expect(findPreferredJourney(journeys, ['deleted', 'oldest', 'older'])?.id).toBe('oldest')
  })

  it('takes the newest journey when none of the preferred ones exist', () => {
    expect(findPreferredJourney(journeys, ['deleted'])?.id).toBe('newest')
  })

  it('finds nothing without journeys', () => {
    expect(findPreferredJourney([], ['older'])).toBeNull()
  })
})

describe('keepJourneyIds', () => {
  it('keeps the order and leaves out missing ids', () => {
    expect(keepJourneyIds([undefined, 'older', null, '', 'newest'])).toEqual(['older', 'newest'])
  })
})
